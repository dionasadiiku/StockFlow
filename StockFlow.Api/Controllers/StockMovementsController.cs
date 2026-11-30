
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
public class StockMovementsController : ControllerBase
{
    private readonly AppDbContext _db;

    public StockMovementsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/stockmovements?productId=5&type=Sale&fromDate=2026-11-01&toDate=2026-11-30&take=100
    [HttpGet]
    public async Task<ActionResult<List<StockMovementDto>>> GetAll(
        int? productId = null,
        string? type = null,
        DateTime? fromDate = null,
        DateTime? toDate = null,
        int take = 100)
    {
        take = Math.Clamp(take, 1, 500);

        if (fromDate.HasValue && toDate.HasValue &&
            fromDate.Value.Date > toDate.Value.Date)
        {
            return BadRequest("From date cannot be after to date.");
        }

        var query = _db.StockMovements
            .AsNoTracking()
            .Include(m => m.Product)
            .AsQueryable();

        // Filter by product
        if (productId.HasValue)
            query = query.Where(m => m.ProductId == productId.Value);

        // Filter by movement type
        if (!string.IsNullOrWhiteSpace(type))
        {
            if (!Enum.TryParse<StockMovementType>(
                type, true, out var movementType) ||
                !Enum.IsDefined(typeof(StockMovementType), movementType))
            {
                return BadRequest("Invalid stock movement type.");
            }

            query = query.Where(m => m.Type == movementType);
        }

        // Filter from the selected date (inclusive)
        if (fromDate.HasValue)
        {
            var startDate = DateTime.SpecifyKind(
                fromDate.Value.Date, DateTimeKind.Utc);

            query = query.Where(m => m.CreatedAt >= startDate);
        }

        // Filter until the selected date (inclusive)
        if (toDate.HasValue)
        {
            var endDate = DateTime.SpecifyKind(
                toDate.Value.Date.AddDays(1), DateTimeKind.Utc);

            query = query.Where(m => m.CreatedAt < endDate);
        }

        var movements = await query
            .OrderByDescending(m => m.CreatedAt)
            .Take(take)
            .ToListAsync();

        return movements
            .Select(m => new StockMovementDto(
                m.Id,
                m.ProductId,
                m.Product?.Name ?? string.Empty,
                m.Type.ToString(),
                m.Change,
                m.QuantityAfter,
                m.Note,
                m.UserEmail,
                m.CreatedAt,
                m.OrderId))
            .ToList();
    }
}
