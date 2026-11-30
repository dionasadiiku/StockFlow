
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

    // Receive a specific quantity from one or more purchase order items.
    public void ReceiveItems(
        IEnumerable<(int PurchaseOrderItemId, int Quantity)> receipts)
    {
        if (Status != PurchaseOrderStatus.Pending &&
            Status != PurchaseOrderStatus.PartiallyReceived)
        {
            throw new InvalidOperationException(
                "Only pending or partially received purchase orders can be received.");
        }

        var receiptList = receipts.ToList();

        if (receiptList.Count == 0)
            throw new InvalidOperationException(
                "At least one item must be received.");

        if (receiptList.Select(r => r.PurchaseOrderItemId).Distinct().Count()
            != receiptList.Count)
        {
            throw new InvalidOperationException(
                "An item can appear only once in a receipt.");
        }

        // Validate every line before changing any stock.
        foreach (var receipt in receiptList)
        {
            var item = Items.FirstOrDefault(
                i => i.Id == receipt.PurchaseOrderItemId);

            if (item is null)
                throw new InvalidOperationException(
                    $"Purchase order item {receipt.PurchaseOrderItemId} was not found.");

            if (receipt.Quantity <= 0)
                throw new InvalidOperationException(
                    "Received quantity must be greater than zero.");

            if (receipt.Quantity > item.RemainingQuantity)
                throw new InvalidOperationException(
                    $"Received quantity exceeds the remaining quantity for {item.Product?.Name}.");
        }

        // Apply the receipt after all lines have passed validation.
        foreach (var receipt in receiptList)
        {
            var item = Items.First(
                i => i.Id == receipt.PurchaseOrderItemId);

            item.Receive(receipt.Quantity);
        }

        UpdateReceivingStatus();
    }

    // Receive all remaining quantities.
    // Kept for the existing full-receiving workflow.
    public void Receive()
    {
        var remainingItems = Items
            .Where(i => i.RemainingQuantity > 0)
            .Select(i => (i.Id, i.RemainingQuantity))
            .ToList();

        ReceiveItems(remainingItems);
    }

    private void UpdateReceivingStatus()
    {
        if (Items.All(i => i.RemainingQuantity == 0))
        {
            Status = PurchaseOrderStatus.Received;
            ReceivedAt = DateTime.UtcNow;
        }
        else
        {
            Status = PurchaseOrderStatus.PartiallyReceived;
            ReceivedAt = null;
        }
    }

    public void Cancel()
    {
        if (Status != PurchaseOrderStatus.Pending &&
            Status != PurchaseOrderStatus.PartiallyReceived)
        {
            throw new InvalidOperationException(
                "Only pending or partially received purchase orders can be cancelled.");
        }

        // Already received goods remain in stock.
        // Only the remaining quantities are cancelled.
        Status = PurchaseOrderStatus.Cancelled;
    }
}
