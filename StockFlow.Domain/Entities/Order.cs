namespace StockFlow.Domain.Entities;

public class Order
{
    public int Id { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // One order has many items
    public List<OrderItem> Items { get; set; } = new();

    // Calculated, not stored in the database
    public decimal Total => Items.Sum(i => i.LineTotal);
}