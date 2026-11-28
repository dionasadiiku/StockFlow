namespace StockFlow.Domain.Entities;

public class PurchaseOrder
{
    public int Id { get; set; }

    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReceivedAt { get; set; }
    public PurchaseOrderStatus Status { get; set; } = PurchaseOrderStatus.Pending;

    public List<PurchaseOrderItem> Items { get; set; } = new();

    // Calculated, not stored in the database
    public decimal Total => Items.Sum(i => i.LineTotal);

    // The goods arrived: put them in stock. The products must be loaded.
    public void Receive()
    {
        if (Status != PurchaseOrderStatus.Pending)
            throw new InvalidOperationException("Only pending purchase orders can be received.");

        foreach (var item in Items)
        {
            if (item.Product is null)
                throw new InvalidOperationException("The products of the purchase order must be loaded.");

            item.Product.IncreaseStock(item.Quantity);
        }

        Status = PurchaseOrderStatus.Received;
        ReceivedAt = DateTime.UtcNow;
    }

    public void Cancel()
    {
        if (Status != PurchaseOrderStatus.Pending)
            throw new InvalidOperationException("Only pending purchase orders can be cancelled.");

        Status = PurchaseOrderStatus.Cancelled;
    }
}