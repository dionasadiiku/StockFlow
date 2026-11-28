namespace StockFlow.Domain.Entities;

public class Order
{
    public int Id { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public OrderStatus Status { get; set; } = OrderStatus.Completed;
    public DateTime? CancelledAt { get; set; }

    // One order has many items
    public List<OrderItem> Items { get; set; } = new();

    // Calculated, not stored in the database
    public decimal Total => Items.Sum(i => i.LineTotal);

    // Cancels the order and puts the stock back. The products must be loaded.
    public void Cancel()
    {
        if (Status == OrderStatus.Cancelled)
            throw new InvalidOperationException("This order is already cancelled.");

        foreach (var item in Items)
        {
            if (item.Product is null)
                throw new InvalidOperationException("The products of the order must be loaded to cancel it.");

            item.Product.IncreaseStock(item.Quantity);
        }

        Status = OrderStatus.Cancelled;
        CancelledAt = DateTime.UtcNow;
    }
}