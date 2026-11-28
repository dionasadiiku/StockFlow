namespace StockFlow.Api.Dtos;

public record StockMovementDto(
    int Id,
    int ProductId,
    string ProductName,
    string Type,
    int Change,
    int QuantityAfter,
    string? Note,
    string UserEmail,
    DateTime CreatedAt,
    int? OrderId);