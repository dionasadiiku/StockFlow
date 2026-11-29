using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using StockFlow.Api.Services;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Tests;

public class LowStockNotifierTests
{
    // A sender that remembers the emails instead of sending them
    private class FakeEmailSender : IEmailSender
    {
        public List<(string[] To, string Subject, string Body)> Sent { get; } = new();

        public Task SendAsync(IEnumerable<string> to, string subject, string htmlBody, CancellationToken ct = default)
        {
            Sent.Add((to.ToArray(), subject, htmlBody));
            return Task.CompletedTask;
        }
    }

    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    private static Product NewProduct(string name, string sku, int quantity, int min = 3) => new()
    {
        Name = name,
        Sku = sku,
        Price = 10m,
        Quantity = quantity,
        MinStockLevel = min,
        Category = new Category { Name = "Misc" }
    };

    private static readonly string[] Admins = { "admin@test.local" };

    [Fact]
    public async Task NotifyAsync_SendsOneEmail_ListingOnlyTheLowProducts()
    {
        using var db = CreateContext();
        db.Products.AddRange(NewProduct("Low mouse", "LOW-1", quantity: 1), NewProduct("Fine laptop", "OK-1", quantity: 10));
        db.SaveChanges();

        var sender = new FakeEmailSender();
        var notifier = new LowStockNotifier(db, sender, NullLogger<LowStockNotifier>.Instance);

        var reported = await notifier.NotifyAsync(Admins);

        Assert.Equal(1, reported);

        var email = Assert.Single(sender.Sent);
        Assert.Equal(Admins, email.To);
        Assert.Contains("1 product", email.Subject);
        Assert.Contains("Low mouse", email.Body);
        Assert.DoesNotContain("Fine laptop", email.Body);
    }

    [Fact]
    public async Task NotifyAsync_DoesNotSendTheSameAlertTwice()
    {
        using var db = CreateContext();
        db.Products.Add(NewProduct("Low mouse", "LOW-1", quantity: 1));
        db.SaveChanges();

        var sender = new FakeEmailSender();
        var notifier = new LowStockNotifier(db, sender, NullLogger<LowStockNotifier>.Instance);

        await notifier.NotifyAsync(Admins);
        var secondRun = await notifier.NotifyAsync(Admins);

        Assert.Equal(0, secondRun);
        Assert.Single(sender.Sent);
    }

    [Fact]
    public async Task NotifyAsync_AlertsAgain_AfterTheProductRecoveredAndRanLowAgain()
    {
        using var db = CreateContext();
        var product = NewProduct("Low mouse", "LOW-1", quantity: 1);
        db.Products.Add(product);
        db.SaveChanges();

        var sender = new FakeEmailSender();
        var notifier = new LowStockNotifier(db, sender, NullLogger<LowStockNotifier>.Instance);

        await notifier.NotifyAsync(Admins);          // first alert

        product.Quantity = 20;                        // restocked
        await notifier.NotifyAsync(Admins);          // recovery is noticed, nothing to send

        product.Quantity = 1;                         // runs low again
        var reported = await notifier.NotifyAsync(Admins);

        Assert.Equal(1, reported);
        Assert.Equal(2, sender.Sent.Count);
    }

    [Fact]
    public async Task NotifyAsync_SendsNothing_AndKeepsTheAlertPending_WhenThereAreNoRecipients()
    {
        using var db = CreateContext();
        var product = NewProduct("Low mouse", "LOW-1", quantity: 1);
        db.Products.Add(product);
        db.SaveChanges();

        var sender = new FakeEmailSender();
        var notifier = new LowStockNotifier(db, sender, NullLogger<LowStockNotifier>.Instance);

        var reported = await notifier.NotifyAsync(Array.Empty<string>());

        Assert.Equal(0, reported);
        Assert.Empty(sender.Sent);
        Assert.Null(product.LowStockNotifiedAt); // still waiting to be reported
    }

    [Fact]
    public async Task NotifyAsync_EncodesProductNamesInTheEmail()
    {
        using var db = CreateContext();
        db.Products.Add(NewProduct("<b>Evil</b>", "LOW-1", quantity: 1));
        db.SaveChanges();

        var sender = new FakeEmailSender();
        var notifier = new LowStockNotifier(db, sender, NullLogger<LowStockNotifier>.Instance);

        await notifier.NotifyAsync(Admins);

        var body = Assert.Single(sender.Sent).Body;
        Assert.Contains("&lt;b&gt;Evil&lt;/b&gt;", body);
        Assert.DoesNotContain("<b>Evil</b>", body);
    }
}