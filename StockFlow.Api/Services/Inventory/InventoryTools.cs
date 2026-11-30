
using Microsoft.EntityFrameworkCore;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Services.Inventory;

public class InventoryTools
{
    private readonly AppDbContext _db;

    public InventoryTools(AppDbContext db)
    {
        _db = db;
    }

    public async Task<object> GetInventoryOverviewAsync()
    {
        var totalProducts = await _db.Products.CountAsync();

        var totalUnits = await _db.Products
            .SumAsync(p => (int?)p.Quantity) ?? 0;

        var lowStockProducts = await _db.Products
            .CountAsync(p => p.Quantity <= p.MinStockLevel);

        return new
        {
            TotalProducts = totalProducts,
            TotalUnits = totalUnits,
            LowStockProducts = lowStockProducts
        };
    }

    public async Task<object> GetLowStockProductsAsync()
    {
        var products = await _db.Products
            .AsNoTracking()
            .Where(p => p.Quantity <= p.MinStockLevel)
            .Select(p => new
            {
                p.Name,
                p.Sku,
                p.Quantity,
                p.MinStockLevel
            })
            .ToListAsync();

        return products;
    }

    public async Task<object> SearchProductsAsync(string searchTerm)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
            return Array.Empty<object>();

        var products = await _db.Products
            .AsNoTracking()
            .Where(p =>
                p.Name.Contains(searchTerm) ||
                p.Sku.Contains(searchTerm))
            .Take(10)
            .Select(p => new
            {
                p.Name,
                p.Sku,
                p.Price,
                p.Quantity,
                p.MinStockLevel
            })
            .ToListAsync();

        return products;
    }
}
