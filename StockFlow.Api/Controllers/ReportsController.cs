using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Services;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // only an Admin can export data
public class ReportsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ReportsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/reports/products.csv
    [HttpGet("products.csv")]
    public async Task<IActionResult> Products()
    {
        var products = await _db.Products
            .Include(p => p.Category)
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .ToListAsync();

        var rows = products.Select(p => new[]
        {
            p.Id.ToString(),
            Csv.Safe(p.Name),
            Csv.Safe(p.Sku),
            Csv.Safe(p.Category?.Name),
            Number(p.Price),
            p.Quantity.ToString(),
            p.MinStockLevel.ToString(),
            p.IsLowStock ? "yes" : "no"
        });

        var headers = new[] { "Id", "Name", "SKU", "Category", "Price", "Quantity", "Min stock", "Low stock" };
        return File(Csv.Build(headers, rows), "text/csv", "products.csv");
    }

    // GET /api/reports/orders.csv
    [HttpGet("orders.csv")]
    public async Task<IActionResult> Orders()
    {
        var orders = await _db.Orders
            .Include(o => o.Items)
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var rows = orders.Select(o => new[]
        {
            o.Id.ToString(),
            Date(o.CreatedAt),
            Csv.Safe(o.CustomerName),
            o.Status.ToString(),
            o.Items.Count.ToString(),
            o.Items.Sum(i => i.Quantity).ToString(),
            Number(o.Total)
        });

        var headers = new[] { "Order", "Created (UTC)", "Customer", "Status", "Lines", "Units", "Total" };
        return File(Csv.Build(headers, rows), "text/csv", "orders.csv");
    }

    // GET /api/reports/stock-movements.csv
    [HttpGet("stock-movements.csv")]
    public async Task<IActionResult> StockMovements()
    {
        var movements = await _db.StockMovements
            .Include(m => m.Product)
            .AsNoTracking()
            .OrderByDescending(m => m.CreatedAt)
            .Take(5000)
            .ToListAsync();

        var rows = movements.Select(m => new[]
        {
            m.Id.ToString(),
            Date(m.CreatedAt),
            Csv.Safe(m.Product?.Name),
            m.Type.ToString(),
            m.Change.ToString(),
            m.QuantityAfter.ToString(),
            Csv.Safe(m.UserEmail),
            Csv.Safe(m.Note),
            m.OrderId?.ToString() ?? string.Empty
        });

        var headers = new[] { "Id", "When (UTC)", "Product", "Type", "Change", "Stock after", "By", "Note", "Order" };
        return File(Csv.Build(headers, rows), "text/csv", "stock-movements.csv");
    }

    // Always a dot as the decimal separator, whatever the language of the server
    private static string Number(decimal value) => value.ToString("0.00", CultureInfo.InvariantCulture);

    private static string Date(DateTime value) => value.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
}