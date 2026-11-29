namespace StockFlow.Api.Dtos;

public record DailySalesDto(DateOnly Date, decimal Revenue, int Orders);

public record TopProductDto(int ProductId, string ProductName, int UnitsSold, decimal Revenue);

public record DashboardDto(
    int Days,
    int TotalProducts,
    int TotalUnits,
    decimal StockValue,
    int LowStockCount,
    int OutOfStockCount,
    int OrdersInPeriod,
    decimal RevenueInPeriod,
    int CancelledInPeriod,
    int PendingPurchaseOrders,
    List<DailySalesDto> SalesByDay,
    List<TopProductDto> TopProducts);