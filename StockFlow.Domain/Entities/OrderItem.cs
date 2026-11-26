namespace StockFlow.Domain.Entities;

public class OrderItem
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int Quantity { get; set; }

    // Price at the time of the order
    public decimal UnitPrice { get; set; }

    public decimal LineTotal => Quantity * UnitPrice;
}