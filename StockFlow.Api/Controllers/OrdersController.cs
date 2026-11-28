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
        // Load all requested products from the database in one query
        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var missing = productIds.Where(id => !products.ContainsKey(id)).ToList();
        if (missing.Count > 0)
            return BadRequest($"Products not found: {string.Join(", ", missing)}");

        var order = new Order { CustomerName = request.CustomerName };

        foreach (var line in request.Items)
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
        }

        // One SaveChanges: the order and the stock changes are saved together or not at all
        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, ToDto(order));
    }

    private static OrderDto ToDto(Order o) =>
        new(o.Id, o.CustomerName, o.CreatedAt, o.Total,
            o.Items.Select(i => new OrderItemDto(
                i.ProductId, i.Product?.Name ?? string.Empty,
                i.Quantity, i.UnitPrice, i.LineTotal)).ToList());
}