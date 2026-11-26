using StockFlow.Domain.Entities;

namespace StockFlow.Tests;

public class ProductTests
{
    // Helper that builds a product so we don't repeat ourselves in every test
    private static Product CreateProduct(int quantity = 10, int minStock = 3)
    {
        return new Product
        {
            Name = "Test Product",
            Sku = "TEST-001",
            Price = 10m,
            Quantity = quantity,
            MinStockLevel = minStock
        };
    }

    [Fact]
    public void IncreaseStock_AddsAmountToQuantity()
    {
        // Arrange
        var product = CreateProduct(quantity: 10);

        // Act
        product.IncreaseStock(5);

        // Assert
        Assert.Equal(15, product.Quantity);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void IncreaseStock_Throws_WhenAmountIsNotPositive(int amount)
    {
        var product = CreateProduct();

        Assert.Throws<ArgumentException>(() => product.IncreaseStock(amount));
    }

    [Fact]
    public void DecreaseStock_SubtractsAmountFromQuantity()
    {
        var product = CreateProduct(quantity: 10);

        product.DecreaseStock(3);

        Assert.Equal(7, product.Quantity);
    }

    [Fact]
    public void DecreaseStock_Throws_WhenNotEnoughStock()
    {
        var product = CreateProduct(quantity: 10);

        Assert.Throws<InvalidOperationException>(() => product.DecreaseStock(15));
    }

    [Fact]
    public void DecreaseStock_DoesNotChangeQuantity_WhenNotEnoughStock()
    {
        var product = CreateProduct(quantity: 10);

        try
        {
            product.DecreaseStock(15);
        }
        catch (InvalidOperationException)
        {
            // expected
        }

        Assert.Equal(10, product.Quantity);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    public void DecreaseStock_Throws_WhenAmountIsNotPositive(int amount)
    {
        var product = CreateProduct();

        Assert.Throws<ArgumentException>(() => product.DecreaseStock(amount));
    }

    [Theory]
    [InlineData(10, 3, false)]  // plenty of stock
    [InlineData(3, 3, true)]    // exactly at the minimum
    [InlineData(2, 5, true)]    // below the minimum
    public void IsLowStock_ReturnsExpectedValue(int quantity, int minStock, bool expected)
    {
        var product = CreateProduct(quantity, minStock);

        Assert.Equal(expected, product.IsLowStock);
    }
}