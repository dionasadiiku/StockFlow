using System.Net;
using System.Text;
using Microsoft.EntityFrameworkCore;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Services;

// Finds the products that just ran low and sends one email about them
public class LowStockNotifier
{
    private readonly AppDbContext _db;
    private readonly IEmailSender _email;
    private readonly ILogger<LowStockNotifier> _logger;

    public LowStockNotifier(AppDbContext db, IEmailSender email, ILogger<LowStockNotifier> logger)
    {
        _db = db;
        _email = email;
        _logger = logger;
    }

    // Returns how many products were reported in the email (0 when nothing was sent)
    public async Task<int> NotifyAsync(IReadOnlyCollection<string> recipients, CancellationToken ct = default)
    {
        // Products that recovered can be reported again the next time they run low
        var recovered = await _db.Products
            .Where(p => p.LowStockNotifiedAt != null && p.Quantity > p.MinStockLevel)
            .ToListAsync(ct);

        foreach (var product in recovered)
            product.LowStockNotifiedAt = null;

        // Products that are low and have not been reported yet
        var low = await _db.Products
            .Include(p => p.Category)
            .Where(p => p.LowStockNotifiedAt == null && p.Quantity <= p.MinStockLevel)
            .OrderBy(p => p.Quantity)
            .ToListAsync(ct);

        var reported = 0;

        if (low.Count > 0 && recipients.Count > 0)
        {
            var subject = $"StockFlow: {low.Count} product(s) running low";
            await _email.SendAsync(recipients, subject, BuildBody(low), ct);

            // Only after the email was really sent, so a failure is retried on the next check
            var now = DateTime.UtcNow;
            foreach (var product in low)
                product.LowStockNotifiedAt = now;

            reported = low.Count;
            _logger.LogInformation("Low-stock email sent for {Count} product(s).", reported);
        }

        await _db.SaveChangesAsync(ct);
        return reported;
    }

    private static string BuildBody(List<Product> products)
    {
        var sb = new StringBuilder();
        sb.Append("<p>These products are at or below their minimum stock level:</p>");
        sb.Append("<table cellpadding=\"6\" style=\"border-collapse:collapse\">");
        sb.Append("<tr><th align=\"left\">Product</th><th align=\"left\">SKU</th><th align=\"left\">Category</th><th>Stock</th><th>Minimum</th></tr>");

        foreach (var p in products)
        {
            // HtmlEncode: a product name must never be able to inject HTML into the email
            sb.Append("<tr>")
              .Append($"<td>{WebUtility.HtmlEncode(p.Name)}</td>")
              .Append($"<td>{WebUtility.HtmlEncode(p.Sku)}</td>")
              .Append($"<td>{WebUtility.HtmlEncode(p.Category?.Name ?? string.Empty)}</td>")
              .Append($"<td align=\"center\">{p.Quantity}</td>")
              .Append($"<td align=\"center\">{p.MinStockLevel}</td>")
              .Append("</tr>");
        }

        sb.Append("</table>");
        sb.Append("<p>Restock them from the Purchase orders page in StockFlow.</p>");
        return sb.ToString();
    }
}