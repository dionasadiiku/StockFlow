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
    private static (int SupplierId, int ProductId) Seed(
        string dbName,
        int quantity)
    {
        using var db = CreateContext(dbName);

        var supplier = new Supplier
        {
            Name = "Test Supplier"
        };

        var product = new Product
        {
            Name = "Dell XPS 13",
            Sku = "LAP-001",
            Price = 100m,
            Quantity = quantity,
            MinStockLevel = 2,
            Category = new Category
            {
                Name = "Laptops"
            }
        };

        db.Suppliers.Add(supplier);
        db.Products.Add(product);
        db.SaveChanges();

        return (supplier.Id, product.Id);
    }

    // Creates a purchase order request
    private static CreatePurchaseOrderRequest RequestFor(
        int supplierId,
        int productId,
        int quantity) => new()
        {
            SupplierId = supplierId,
            Items = new List<CreatePurchaseOrderItemRequest>
        {
            new()
            {
                ProductId = productId,
                Quantity = quantity,
                UnitCost = 40m
            }
        }
        };

    // Creates a purchase order and returns its ID and item ID
    private static async Task<(int OrderId, int ItemId)> PlaceOrder(
        string dbName,
        int supplierId,
        int productId,
        int quantity)
    {
        using var db = CreateContext(dbName);

        var result = await new PurchaseOrdersController(db)
            .Create(RequestFor(supplierId, productId, quantity));

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);

        var order = Assert.IsType<PurchaseOrderDto>(created.Value);

        var item = Assert.Single(order.Items);

        return (order.Id, item.Id);
    }

    // Creates a request for receiving a specific quantity
    private static ReceivePurchaseOrderRequest ReceiveRequestFor(
        int itemId,
        int quantity)
    {
        return new ReceivePurchaseOrderRequest
        {
            Items = new List<ReceivePurchaseOrderItemRequest>
            {
                new()
                {
                    PurchaseOrderItemId = itemId,
                    Quantity = quantity
                }
            }
        };
    }

    [Fact]
    public async Task Create_StartsAsPending_AndDoesNotChangeStock()
    {
        var dbName = Guid.NewGuid().ToString();

        var (supplierId, productId) = Seed(dbName, quantity: 10);

        var (orderId, _) = await PlaceOrder(
            dbName,
            supplierId,
            productId,
            quantity: 5);

        using var db = CreateContext(dbName);

        var product = await db.Products.SingleAsync(
            p => p.Id == productId);

        Assert.Equal(10, product.Quantity);

        var order = await db.PurchaseOrders.SingleAsync(
            o => o.Id == orderId);

        Assert.Equal(PurchaseOrderStatus.Pending, order.Status);
    }

    [Fact]
    public async Task Receive_IncreasesStock_AndWritesHistory()
    {
        var dbName = Guid.NewGuid().ToString();

        var (supplierId, productId) = Seed(dbName, quantity: 10);

        var (orderId, itemId) = await PlaceOrder(
            dbName,
            supplierId,
            productId,
            quantity: 5);

        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 5));

            Assert.Equal("Received", result.Value!.Status);
        }

        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(
                p => p.Id == productId);

            Assert.Equal(15, product.Quantity);

            var movement = await db.StockMovements.SingleAsync();

            Assert.Equal(StockMovementType.Purchase, movement.Type);
            Assert.Equal(5, movement.Change);
            Assert.Equal(15, movement.QuantityAfter);
        }
    }

    [Fact]
    public async Task Receive_PartiallyIncreasesStock_AndCanBeReceivedAgain()
    {
        var dbName = Guid.NewGuid().ToString();

        var (supplierId, productId) = Seed(dbName, quantity: 10);

        var (orderId, itemId) = await PlaceOrder(
            dbName,
            supplierId,
            productId,
            quantity: 5);

        // First delivery: only 2 out of 5 items arrive
        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 2));

            Assert.Equal("PartiallyReceived", result.Value!.Status);
        }

        // Stock should increase only by 2
        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(
                p => p.Id == productId);

            Assert.Equal(12, product.Quantity);

            var order = await db.PurchaseOrders
                .Include(o => o.Items)
                .SingleAsync(o => o.Id == orderId);

            var item = Assert.Single(order.Items);

            Assert.Equal(2, item.ReceivedQuantity);
            Assert.Equal(3, item.RemainingQuantity);
        }

        // Second delivery: the remaining 3 items arrive
        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 3));

            Assert.Equal("Received", result.Value!.Status);
        }

        // All 5 items should now be in stock
        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(
                p => p.Id == productId);

            Assert.Equal(15, product.Quantity);

            var movements = await db.StockMovements.ToListAsync();

            Assert.Equal(2, movements.Count);
            Assert.All(
                movements,
                movement => Assert.Equal(
                    StockMovementType.Purchase,
                    movement.Type));

            Assert.Equal(5, movements.Sum(m => m.Change));
        }
    }

    [Fact]
    public async Task Receive_ReturnsConflict_WhenAlreadyReceived()
    {
        var dbName = Guid.NewGuid().ToString();

        var (supplierId, productId) = Seed(dbName, quantity: 10);

        var (orderId, itemId) = await PlaceOrder(
            dbName,
            supplierId,
            productId,
            quantity: 5);

        // First receive should succeed
        using (var db = CreateContext(dbName))
        {
            await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 5));
        }

        // Receiving the same completed order again should fail
        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 5));

            Assert.IsType<ConflictObjectResult>(result.Result);

            // Stock must not be increased twice
            var product = await db.Products.SingleAsync(
                p => p.Id == productId);

            Assert.Equal(15, product.Quantity);
        }
    }

    [Fact]
    public async Task Cancel_KeepsStock_AndThenReceiveIsRejected()
    {
        var dbName = Guid.NewGuid().ToString();

        var (supplierId, productId) = Seed(dbName, quantity: 10);

        var (orderId, itemId) = await PlaceOrder(
            dbName,
            supplierId,
            productId,
            quantity: 5);

        // Cancel the pending purchase order
        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Cancel(orderId);

            Assert.Equal("Cancelled", result.Value!.Status);
        }

        // A cancelled order cannot be received
        using (var db = CreateContext(dbName))
        {
            var result = await new PurchaseOrdersController(db)
                .Receive(
                    orderId,
                    ReceiveRequestFor(itemId, quantity: 5));

            Assert.IsType<ConflictObjectResult>(result.Result);

            var product = await db.Products.SingleAsync(
                p => p.Id == productId);

            Assert.Equal(10, product.Quantity);
        }
    }

    [Fact]
    public async Task Create_ReturnsBadRequest_WhenSupplierDoesNotExist()
    {
        var dbName = Guid.NewGuid().ToString();

        var (_, productId) = Seed(dbName, quantity: 10);

        using var db = CreateContext(dbName);

        var result = await new PurchaseOrdersController(db)
            .Create(RequestFor(9999, productId, quantity: 5));

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }
}