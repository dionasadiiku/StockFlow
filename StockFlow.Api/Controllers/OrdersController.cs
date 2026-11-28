using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // any logged-in user (Admin or Staff) can work with orders
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/orders
    [HttpGet]
    public async Task<ActionResult<List<OrderDto>>> GetAll()
    {
        var orders = await _db.Orders
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(ToDto).ToList();
    }

    // GET /api/orders/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> GetById(int id)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        return ToDto(order);
    }

    // POST /api/orders
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderRequest request)
    {
        // If the same product appears on several lines, add the quantities together
        var lines = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .ToList();

        // Load all requested products from the database in one query
        var productIds = lines.Select(l => l.ProductId).ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var missing = productIds.Where(id => !products.ContainsKey(id)).ToList();
        if (missing.Count > 0)
            return BadRequest($"Products not found: {string.Join(", ", missing)}");

        var order = new Order { CustomerName = request.CustomerName };
        var movements = new List<StockMovement>();
        var user = CurrentUser();

        foreach (var line in lines)
        {
            var product = products[line.ProductId];

            // The business rule lives in the Product entity (Domain)
            try
            {
                product.DecreaseStock(line.Quantity);
            }
            catch (InvalidOperationException)
            {
                return BadRequest($"Not enough stock for '{product.Name}'. Available: {product.Quantity}.");
            }

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Product = product,
                Quantity = line.Quantity,
                UnitPrice = product.Price
            });

            movements.Add(StockMovement.Create(
                product, -line.Quantity, StockMovementType.Sale,
                $"Order for {request.CustomerName}", user, order));
        }

        // One SaveChanges: the order, the stock changes and the history are saved together or not at all
        _db.Orders.Add(order);
        _db.StockMovements.AddRange(movements);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, ToDto(order));
    }

    // POST /api/orders/5/cancel (Admin only)
    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<OrderDto>> Cancel(int id)
    {
        // Tracked on purpose: cancelling changes the stock of the products
        var order = await _db.Orders
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.Status == OrderStatus.Cancelled)
            return Conflict("This order is already cancelled.");

        // The business rule lives in the Order entity (Domain): it puts the stock back
        order.Cancel();

        var user = CurrentUser();
        foreach (var item in order.Items)
        {
            _db.StockMovements.Add(StockMovement.Create(
                item.Product!, item.Quantity, StockMovementType.Cancellation,
                $"Order #{order.Id} cancelled", user, order));
        }

        await _db.SaveChangesAsync();
        return ToDto(order);
    }

    // The email of the logged-in user, stored in the stock history
    private string CurrentUser() => User?.Identity?.Name ?? "unknown";

    private static OrderDto ToDto(Order o) =>
        new(o.Id, o.CustomerName, o.CreatedAt, o.Total, o.Status.ToString(),
            o.Items.Select(i => new OrderItemDto(
                i.ProductId, i.Product?.Name ?? string.Empty,
                i.Quantity, i.UnitPrice, i.LineTotal)).ToList());
}