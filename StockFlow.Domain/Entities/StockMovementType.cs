namespace StockFlow.Domain.Entities;

public enum StockMovementType
{
    InitialStock,
    Sale,
    Restock,
    Cancellation,
    Purchase
}