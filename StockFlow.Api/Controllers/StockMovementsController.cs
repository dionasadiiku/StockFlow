using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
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

    // GET /api/stockmovements?productId=5&take=100
    [HttpGet]
    public async Task<ActionResult<List<StockMovementDto>>> GetAll(int? productId = null, int take = 100)
    {
        take = Math.Clamp(take, 1, 500);

        var query = _db.StockMovements
            .AsNoTracking()
            .Include(m => m.Product)
            .AsQueryable();

        if (productId.HasValue)
            query = query.Where(m => m.ProductId == productId.Value);

        var movements = await query
            .OrderByDescending(m => m.CreatedAt)
            .Take(take)
            .ToListAsync();

        return movements
            .Select(m => new StockMovementDto(
                m.Id, m.ProductId, m.Product?.Name ?? string.Empty, m.Type.ToString(),
                m.Change, m.QuantityAfter, m.Note, m.UserEmail, m.CreatedAt, m.OrderId))
            .ToList();
    }
}