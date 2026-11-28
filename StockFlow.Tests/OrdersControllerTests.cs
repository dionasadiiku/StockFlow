using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Controllers;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Tests;

public class OrdersControllerTests
{
    // Each test gets its own empty in-memory database
    private static AppDbContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;

        return new AppDbContext(options);
    }

    // Puts one category and one product in the database and returns the product id
    private static int SeedProduct(string dbName, int quantity, decimal price = 100m)
    {
        using var db = CreateContext(dbName);

        var category = new Category { Name = "Laptops" };
        var product = new Product
        {
            Name = "Dell XPS 13",
            Sku = "LAP-001",
            Price = price,
            Quantity = quantity,
            MinStockLevel = 2,
            Category = category
        };

        db.Products.Add(product);
        db.SaveChanges();
        return product.Id;
    }

    private static CreateOrderRequest OrderFor(int productId, int quantity) => new()
    {
        CustomerName = "Test Customer",
        Items = new List<CreateOrderItemRequest>
        {
            new() { ProductId = productId, Quantity = quantity }
        }
    };

    [Fact]
    public async Task Create_ReducesStock_AndReturnsCreated()
    {
        // Arrange
        var dbName = Guid.NewGuid().ToString();
        var productId = SeedProduct(dbName, quantity: 10);

        // Act
        using (var db = CreateContext(dbName))
        {
            var controller = new OrdersController(db);
            var result = await controller.Create(OrderFor(productId, 3));

            // Assert: the API answered 201 Created
            Assert.IsType<CreatedAtActionResult>(result.Result);
        }

        // Assert: read the product again with a NEW context, so we check what was really saved
        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(7, product.Quantity);
        }
    }

    [Fact]
    public async Task Create_CalculatesTotalFromProductPrice()
    {
        var dbName = Guid.NewGuid().ToString();
        var productId = SeedProduct(dbName, quantity: 10, price: 50m);

        using var db = CreateContext(dbName);
        var controller = new OrdersController(db);

        var result = await controller.Create(OrderFor(productId, 3));

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        var order = Assert.IsType<OrderDto>(created.Value);
        Assert.Equal(150m, order.Total); // 3 x 50
    }

    [Fact]
    public async Task Create_ReturnsBadRequest_AndKeepsStock_WhenNotEnoughStock()
    {
        var dbName = Guid.NewGuid().ToString();
        var productId = SeedProduct(dbName, quantity: 5);

        using (var db = CreateContext(dbName))
        {
            var controller = new OrdersController(db);
            var result = await controller.Create(OrderFor(productId, 50));

            Assert.IsType<BadRequestObjectResult>(result.Result);
        }

        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(5, product.Quantity); // nothing changed

            Assert.Empty(db.Orders);           // and no order was saved
        }
    }

    [Fact]
    public async Task Create_ReturnsBadRequest_WhenProductDoesNotExist()
    {
        var dbName = Guid.NewGuid().ToString();
        SeedProduct(dbName, quantity: 5);

        using var db = CreateContext(dbName);
        var controller = new OrdersController(db);

        var result = await controller.Create(OrderFor(productId: 9999, quantity: 1));

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }

    // Creates an order through the controller and returns its id
    private static async Task<int> PlaceOrder(string dbName, int productId, int quantity)
    {
        using var db = CreateContext(dbName);
        var controller = new OrdersController(db);

        var result = await controller.Create(OrderFor(productId, quantity));
        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        return Assert.IsType<OrderDto>(created.Value).Id;
    }

    [Fact]
    public async Task Cancel_RestoresStock_AndWritesHistory()
    {
        var dbName = Guid.NewGuid().ToString();
        var productId = SeedProduct(dbName, quantity: 10);
        var orderId = await PlaceOrder(dbName, productId, 4);

        using (var db = CreateContext(dbName))
        {
            var controller = new OrdersController(db);
            var result = await controller.Cancel(orderId);

            Assert.Equal("Cancelled", result.Value!.Status);
        }

        using (var db = CreateContext(dbName))
        {
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(10, product.Quantity);

            // one movement for the sale and one for the cancellation
            Assert.Equal(2, await db.StockMovements.CountAsync());
        }
    }

    [Fact]
    public async Task Cancel_ReturnsConflict_WhenOrderIsAlreadyCancelled()
    {
        var dbName = Guid.NewGuid().ToString();
        var productId = SeedProduct(dbName, quantity: 10);
        var orderId = await PlaceOrder(dbName, productId, 4);

        using (var db = CreateContext(dbName))
        {
            await new OrdersController(db).Cancel(orderId);
        }

        using (var db = CreateContext(dbName))
        {
            var result = await new OrdersController(db).Cancel(orderId);
            Assert.IsType<ConflictObjectResult>(result.Result);

            // the stock was not restored twice
            var product = await db.Products.SingleAsync(p => p.Id == productId);
            Assert.Equal(10, product.Quantity);
        }
    }

    [Fact]
    public async Task Cancel_ReturnsNotFound_WhenOrderDoesNotExist()
    {
        var dbName = Guid.NewGuid().ToString();
        SeedProduct(dbName, quantity: 10);

        using var db = CreateContext(dbName);
        var result = await new OrdersController(db).Cancel(9999);

        Assert.IsType<NotFoundResult>(result.Result);
    }
}