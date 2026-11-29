namespace StockFlow.Domain.Entities;

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty; // unique product code
    public decimal Price { get; set; }
    public int Quantity { get; set; }
    public int MinStockLevel { get; set; }

    // Link to the category
    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    // When the low-stock email for this product was sent. Null means no alert is pending or sent.
    public DateTime? LowStockNotifiedAt { get; set; }

    // True when stock is at or below the minimum level
    public bool IsLowStock => Quantity <= MinStockLevel;

    public void IncreaseStock(int amount)
    {
        if (amount <= 0)
            throw new ArgumentException("Amount must be positive.", nameof(amount));

        Quantity += amount;
    }

    public void DecreaseStock(int amount)
    {
        if (amount <= 0)
            throw new ArgumentException("Amount must be positive.", nameof(amount));

        if (amount > Quantity)
            throw new InvalidOperationException("Not enough stock.");

        Quantity -= amount;
    }
}