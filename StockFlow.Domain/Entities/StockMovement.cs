namespace StockFlow.Domain.Entities;

// One row in the stock history: what changed, by how much, why and who did it
public class StockMovement
{
    public int Id { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    // Positive when stock goes up, negative when it goes down
    public int Change { get; set; }

    // The stock level right after this change
    public int QuantityAfter { get; set; }

    public StockMovementType Type { get; set; }
    public string? Note { get; set; }
    public string UserEmail { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Set when the movement comes from an order (a sale or a cancellation)
    public int? OrderId { get; set; }
    public Order? Order { get; set; }

    // Call this AFTER the product quantity has been changed, so QuantityAfter is correct
    public static StockMovement Create(
        Product product, int change, StockMovementType type,
        string? note, string userEmail, Order? order = null)
    {
        return new StockMovement
        {
            Product = product,
            Change = change,
            QuantityAfter = product.Quantity,
            Type = type,
            Note = note,
            UserEmail = userEmail,
            Order = order
        };
    }
}