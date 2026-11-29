using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

// Outgoing
public record PurchaseOrderItemDto(int ProductId, string ProductName, int Quantity, decimal UnitCost, decimal LineTotal);

public record PurchaseOrderDto(
    int Id,
    int SupplierId,
    string SupplierName,
    DateTime CreatedAt,
    DateTime? ReceivedAt,
    decimal Total,
    string Status,
    List<PurchaseOrderItemDto> Items);

// Incoming
public class CreatePurchaseOrderItemRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 100000)]
    public int Quantity { get; set; }

    [Range(0.01, 1000000)]
    public decimal UnitCost { get; set; }
}

public class CreatePurchaseOrderRequest
{
    [Range(1, int.MaxValue)]
    public int SupplierId { get; set; }

    [Required, MinLength(1)]
    public List<CreatePurchaseOrderItemRequest> Items { get; set; } = new();
}