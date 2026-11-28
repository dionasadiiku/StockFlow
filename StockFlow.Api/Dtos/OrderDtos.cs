using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

// Outgoing
public record OrderItemDto(int ProductId, string ProductName, int Quantity, decimal UnitPrice, decimal LineTotal);

public record OrderDto(int Id, string CustomerName, DateTime CreatedAt, decimal Total, string Status, List<OrderItemDto> Items);

// Incoming
public class CreateOrderItemRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 100000)]
    public int Quantity { get; set; }
}

public class CreateOrderRequest
{
    [Required, StringLength(200)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, MinLength(1)]
    public List<CreateOrderItemRequest> Items { get; set; } = new();
}