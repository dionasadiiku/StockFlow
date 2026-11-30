using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;

    public DashboardController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/dashboard/summary?days=30
    [HttpGet("summary")]
    public async Task<ActionResult<DashboardDto>> GetSummary(int days = 30)
    {
        days = Math.Clamp(days, 1, 90);
        var from = DateTime.UtcNow.Date.AddDays(-(days - 1));

        // Stock figures
        var products = await _db.Products
            .AsNoTracking()
            .Select(p => new { p.Price, p.Quantity, p.MinStockLevel })
            .ToListAsync();

        // Every sold line of the completed orders in the period
        var sold = await _db.OrderItems
            .AsNoTracking()
            .Where(i => i.Order!.Status == OrderStatus.Completed && i.Order.CreatedAt >= from)
            .Select(i => new
            {
                i.OrderId,
                i.ProductId,
                ProductName = i.Product!.Name,
                i.Quantity,
                Revenue = i.Quantity * i.UnitPrice,
                CreatedAt = i.Order!.CreatedAt
            })
            .ToListAsync();

        // One entry per day, including the days without sales, so the chart has no gaps
        var salesByDay = Enumerable.Range(0, days)
            .Select(offset =>
            {
                var day = from.AddDays(offset).Date;
                var daySales = sold.Where(s => s.CreatedAt.Date == day).ToList();

                return new DailySalesDto(
                    DateOnly.FromDateTime(day),
                    daySales.Sum(s => s.Revenue),
                    daySales.Select(s => s.OrderId).Distinct().Count());
            })
            .ToList();

        var topProducts = sold
            .GroupBy(s => new { s.ProductId, s.ProductName })
            .Select(g => new TopProductDto(
                g.Key.ProductId, g.Key.ProductName,
                g.Sum(x => x.Quantity), g.Sum(x => x.Revenue)))
            .OrderByDescending(t => t.UnitsSold)
            .ThenByDescending(t => t.Revenue)
            .Take(5)
            .ToList();

// Count orders by the actual cancellation date
var cancelled = await _db.Orders
    .CountAsync(o =>
        o.Status == OrderStatus.Cancelled &&
        o.CancelledAt >= from);

// Include pending and partially received purchase orders
var openPurchases = await _db.PurchaseOrders
    .CountAsync(o =>
        o.Status == PurchaseOrderStatus.Pending ||
        o.Status == PurchaseOrderStatus.PartiallyReceived);

        return new DashboardDto(
            days,
            products.Count,
            products.Sum(p => p.Quantity),
            products.Sum(p => p.Price * p.Quantity),
            products.Count(p => p.Quantity <= p.MinStockLevel),
            products.Count(p => p.Quantity == 0),
            sold.Select(s => s.OrderId).Distinct().Count(),
            sold.Sum(s => s.Revenue),
            cancelled,
            openPurchases,
            salesByDay,
            topProducts);
    }
}