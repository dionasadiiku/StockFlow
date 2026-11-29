using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Controllers;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Tests;

public class PurchaseOrdersControllerTests
{
    // Each test gets its own empty in-memory database
    private static AppDbContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;

        return new AppDbContext(options);
    }

    // Puts one supplier and one product in the database
    private static (int SupplierId, int ProductId) Seed(string dbName, int quantity)
    {
        using var db = CreateContext(dbName);

        var supplier = new Supplier { Name = "Test Supplier" };
        var product = new Product
        {
            Name = "Dell XPS 13",
            Sku = "LAP-001",
            Price = 100m,
            Quantity = quantity,
            MinStockLevel = 2,
            Category = new Category { Name = "Laptops" }
        };

        db.Suppliers.Add(supplier);
        db.Products.Add(product);
        db.SaveChanges();

        return (supplier.Id, product.Id);
    }

    private static CreatePurchaseOrderRequest RequestFor(int supplierId, int productId, int quantity) => new()
    {
        SupplierId = supplierId,
        Items = new List<CreatePurchaseOrderItemRequest>
        {
            new() { ProductId = productId, Quantity = quantity, UnitCost = 40m }
        }
    };

    // Creates a purchase order through the controller and returns its id
    private static async Task<int> PlaceOrder(string dbName, int supplierId, int productId, int quantity)
    {
        using var db = CreateContext(dbName);
        var result = await new PurchaseOrdersController(db).Create(RequestFor(supplierId, productId, quantity));

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        return Assert.IsType<PurchaseOrderDto>(created.Value).Id;
    }

    [Fact]
    public async Task Create_StartsAsPending_AndDoesNotChangeStock()
    {
        var dbName = Guid.NewGuid().ToString();
        var (supplierId, productId) = Seed(dbName, quantity: 10);

        await PlaceOrder(dbName, supplierId, productId, 5);

        using var db = CreateContext(dbName);
        var product = await db.Products.SingleAsync(p => p.Id == productId);
        Assert.Equal(10, product.Quantity);

        var order = await db.PurchaseOrders.SingleAsync();
        Assert.Equal(PurchaseOrderStatus.Pending, order.Status);
    }

    [Fact]
    public async Task Receive_IncreasesStock_AndWritesHistory()
    {
        var dbName = Guid.NewGuid().ToString();
        var (supplierId, productId) = Seed(dbName, quantity: 10);
        var orderId = await PlaceOrder(dbName, supplierId, productId, 5);

        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db).Receive(orderId);
            Assert.Equal("Received", result.Value!.Status);
        }

        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(15, product.Quantity);

            var movement = await db.StockMovements.SingleAsync();
            Assert.Equal(StockMovementType.Purchase, movement.Type);
            Assert.Equal(5, movement.Change);
            Assert.Equal(15, movement.QuantityAfter);
        }
    }

    [Fact]
    public async Task Receive_ReturnsConflict_WhenAlreadyReceived()
    {
        var dbName = Guid.NewGuid().ToString();
        var (supplierId, productId) = Seed(dbName, quantity: 10);
        var orderId = await PlaceOrder(dbName, supplierId, productId, 5);

        using (var db = CreateContext(dbName))
        {
            await new PurchaseOrdersController(db).Receive(orderId);
        }

        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db).Receive(orderId);
            Assert.IsType<ConflictObjectResult>(result.Result);

            // the stock was not increased twice
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(15, product.Quantity);
        }
    }

    [Fact]
    public async Task Cancel_KeepsStock_AndThenReceiveIsRejected()
    {
        var dbName = Guid.NewGuid().ToString();
        var (supplierId, productId) = Seed(dbName, quantity: 10);
        var orderId = await PlaceOrder(dbName, supplierId, productId, 5);

        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db).Cancel(orderId);
            Assert.Equal("Cancelled", result.Value!.Status);
        }

        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db).Receive(orderId);
            Assert.IsType<ConflictObjectResult>(result.Result);

            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(10, product.Quantity);
        }
    }

    [Fact]
    public async Task Create_ReturnsBadRequest_WhenSupplierDoesNotExist()
    {
        var dbName = Guid.NewGuid().ToString();
        var (_, productId) = Seed(dbName, quantity: 10);

        using var db = CreateContext(dbName);
        var result = await new PurchaseOrdersController(db).Create(RequestFor(9999, productId, 5));

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }
}