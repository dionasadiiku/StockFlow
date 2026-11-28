namespace StockFlow.Domain.Entities;

public class PurchaseOrderItem
{
    public int Id { get; set; }

    public int PurchaseOrderId { get; set; }
    public PurchaseOrder? PurchaseOrder { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int Quantity { get; set; }

    // What we pay the supplier for one unit
    public decimal UnitCost { get; set; }

    public decimal LineTotal => Quantity * UnitCost;
}