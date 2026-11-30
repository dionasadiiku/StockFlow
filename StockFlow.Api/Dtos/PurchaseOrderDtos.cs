
using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

// Outgoing purchase order item
public record PurchaseOrderItemDto(
    int Id,
    int ProductId,
    string ProductName,
    int Quantity,
    int ReceivedQuantity,
    int RemainingQuantity,
    decimal UnitCost,
    decimal LineTotal);

// Complete purchase order response
public record PurchaseOrderDto(
    int Id,
    int SupplierId,
    string SupplierName,
    DateTime CreatedAt,
    DateTime? ReceivedAt,
    decimal Total,
    string Status,
    List<PurchaseOrderItemDto> Items);

// Incoming: create a purchase order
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

// Incoming: receive specific quantities from a purchase order
public class ReceivePurchaseOrderRequest
{
    [Required, MinLength(1)]
    public List<ReceivePurchaseOrderItemRequest> Items { get; set; } = new();
}

public class ReceivePurchaseOrderItemRequest
{
    [Range(1, int.MaxValue)]
    public int PurchaseOrderItemId { get; set; }

    // Quantity received in this delivery, not the original ordered quantity
    [Range(1, 100000)]
    public int Quantity { get; set; }
}
