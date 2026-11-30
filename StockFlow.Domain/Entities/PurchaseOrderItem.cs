namespace StockFlow.Domain.Entities;

public class PurchaseOrderItem
{
    public int Id { get; set; }

    public int PurchaseOrderId { get; set; }
    public PurchaseOrder? PurchaseOrder { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    // Originally ordered quantity
    public int Quantity { get; set; }

    // Quantity received from the supplier so far
    public int ReceivedQuantity { get; private set; } = 0;

    // Quantity still expected from the supplier
    public int RemainingQuantity => Quantity - ReceivedQuantity;

    // Purchase price per unit
    public decimal UnitCost { get; set; }

    public decimal LineTotal => Quantity * UnitCost;

    public void Receive(int amount)
    {
        if (amount <= 0)
            throw new ArgumentException(
                "Received quantity must be positive.",
                nameof(amount));

        if (amount > RemainingQuantity)
            throw new InvalidOperationException(
                "Received quantity cannot exceed the remaining quantity.");

        if (Product is null)
            throw new InvalidOperationException(
                "The product must be loaded before receiving.");

        Product.IncreaseStock(amount);
        ReceivedQuantity += amount;
    }
}