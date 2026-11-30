using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Controllers;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Tests;

public class DashboardControllerTests
{
    // Each test gets its own empty in-memory database
    private static AppDbContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public async Task GetSummary_CalculatesStockAndSalesFigures()
    {
        var dbName = Guid.NewGuid().ToString();

        using (var db = CreateContext(dbName))
        {
            var category = new Category { Name = "Laptops" };

            var a = new Product
            {
                Name = "A",
                Sku = "A-1",
                Price = 100m,
                Quantity = 10,
                MinStockLevel = 3,
                Category = category
            };

            var b = new Product
            {
                Name = "B",
                Sku = "B-1",
                Price = 50m,
                Quantity = 2,
                MinStockLevel = 5,
                Category = category
            };

            var completed = new Order
            {
                CustomerName = "One",
                Status = OrderStatus.Completed
            };

            completed.Items.Add(new OrderItem
            {
                Product = a,
                Quantity = 2,
                UnitPrice = 100m
            });

            var cancelled = new Order
            {
                CustomerName = "Two",
                Status = OrderStatus.Cancelled,
                CancelledAt = DateTime.UtcNow
            };

            cancelled.Items.Add(new OrderItem
            {
                Product = a,
                Quantity = 1,
                UnitPrice = 100m
            });

            db.AddRange(a, b, completed, cancelled);
            db.SaveChanges();
        }

        using (var db = CreateContext(dbName))
        {
            var result = await new DashboardController(db).GetSummary(30);
            var summary = result.Value!;

            Assert.Equal(2, summary.TotalProducts);
            Assert.Equal(12, summary.TotalUnits);
            Assert.Equal(1100m, summary.StockValue);

            // Only B is at or below its minimum
            Assert.Equal(1, summary.LowStockCount);
            Assert.Equal(0, summary.OutOfStockCount);

            // The cancelled order is not counted as a sale
            Assert.Equal(1, summary.OrdersInPeriod);
            Assert.Equal(200m, summary.RevenueInPeriod);
            Assert.Equal(1, summary.CancelledInPeriod);

            var top = Assert.Single(summary.TopProducts);

            Assert.Equal("A", top.ProductName);
            Assert.Equal(2, top.UnitsSold);

            // One entry per day, and today holds the sale
            Assert.Equal(30, summary.SalesByDay.Count);
            Assert.Equal(200m, summary.SalesByDay.Last().Revenue);
        }
    }

    [Fact]
    public async Task GetSummary_LimitsThePeriodToNinetyDays()
    {
        var dbName = Guid.NewGuid().ToString();

        using var db = CreateContext(dbName);

        var result = await new DashboardController(db).GetSummary(1000);

        Assert.Equal(90, result.Value!.Days);
        Assert.Equal(90, result.Value.SalesByDay.Count);
    }

    [Fact]
    public async Task GetSummary_CountsProductsThatAreOutOfStock()
    {
        var dbName = Guid.NewGuid().ToString();

        using (var db = CreateContext(dbName))
        {
            db.Products.Add(new Product
            {
                Name = "Empty",
                Sku = "E-1",
                Price = 10m,
                Quantity = 0,
                MinStockLevel = 2,
                Category = new Category { Name = "Misc" }
            });

            db.SaveChanges();
        }

        using (var db = CreateContext(dbName))
        {
            var result = await new DashboardController(db).GetSummary(7);

            Assert.Equal(1, result.Value!.OutOfStockCount);
            Assert.Equal(1, result.Value.LowStockCount);
        }
    }
}