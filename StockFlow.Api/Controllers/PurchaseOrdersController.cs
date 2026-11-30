using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // only an Admin manages purchase orders
public class PurchaseOrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public PurchaseOrdersController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/purchaseorders
    [HttpGet]
    public async Task<ActionResult<List<PurchaseOrderDto>>> GetAll()
    {
        var orders = await _db.PurchaseOrders
            .Include(o => o.Supplier)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(ToDto).ToList();
    }

    // GET /api/purchaseorders/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PurchaseOrderDto>> GetById(int id)
    {
        var order = await _db.PurchaseOrders
            .Include(o => o.Supplier)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        return ToDto(order);
    }

    // GET /api/purchaseorders/supplier/5
    [HttpGet("supplier/{supplierId:int}")]
    public async Task<ActionResult<List<PurchaseOrderDto>>> GetBySupplier(int supplierId)
    {
        var supplierExists = await _db.Suppliers
            .AnyAsync(s => s.Id == supplierId);

        if (!supplierExists)
            return NotFound("Supplier not found.");

        var orders = await _db.PurchaseOrders
            .Include(o => o.Supplier)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .AsNoTracking()
            .Where(o => o.SupplierId == supplierId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(ToDto).ToList();
    }
    // POST /api/purchaseorders
    [HttpPost]
    public async Task<ActionResult<PurchaseOrderDto>> Create(CreatePurchaseOrderRequest request)
    {
        var supplier = await _db.Suppliers.FindAsync(request.SupplierId);
        if (supplier is null)
            return BadRequest("Supplier does not exist.");

        var productIds = request.Items.Select(i => i.ProductId).ToList();
        if (productIds.Distinct().Count() != productIds.Count)
            return BadRequest("Each product can appear only once in a purchase order.");

        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        var missing = productIds.Where(id => !products.ContainsKey(id)).ToList();
        if (missing.Count > 0)
            return BadRequest($"Products not found: {string.Join(", ", missing)}");

        var order = new PurchaseOrder { SupplierId = supplier.Id, Supplier = supplier };

        foreach (var line in request.Items)
        {
            var product = products[line.ProductId];

            order.Items.Add(new PurchaseOrderItem
            {
                ProductId = product.Id,
                Product = product,
                Quantity = line.Quantity,
                UnitCost = line.UnitCost
            });
        }

        _db.PurchaseOrders.Add(order);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, ToDto(order));
    }


    // POST /api/purchaseorders/5/receive
    [HttpPost("{id:int}/receive")]
    public async Task<ActionResult<PurchaseOrderDto>> Receive(
        int id,
        ReceivePurchaseOrderRequest request)
    {
        var order = await _db.PurchaseOrders
            .Include(o => o.Supplier)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.Status != PurchaseOrderStatus.Pending &&
            order.Status != PurchaseOrderStatus.PartiallyReceived)
        {
            return Conflict(
                "Only pending or partially received purchase orders can be received.");
        }

        var receipts = request.Items
            .Select(i => (
                PurchaseOrderItemId: i.PurchaseOrderItemId,
                Quantity: i.Quantity))
            .ToList();

        try
        {
            // Update the received quantities and product stock.
            order.ReceiveItems(receipts);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }

        // Create stock movements only for quantities received now.
        foreach (var receipt in receipts)
        {
            var item = order.Items.Single(
                i => i.Id == receipt.PurchaseOrderItemId);

            _db.StockMovements.Add(StockMovement.Create(
                item.Product!,
                receipt.Quantity,
                StockMovementType.Purchase,
                $"Purchase order #{order.Id} from {order.Supplier?.Name}",
                CurrentUser()));
        }

        await _db.SaveChangesAsync();

        return ToDto(order);
    }


    // POST /api/purchaseorders/5/cancel
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<PurchaseOrderDto>> Cancel(int id)
    {
        var order = await _db.PurchaseOrders
            .Include(o => o.Supplier)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.Status != PurchaseOrderStatus.Pending)
            return Conflict("Only pending purchase orders can be cancelled.");

        order.Cancel();

        await _db.SaveChangesAsync();
        return ToDto(order);
    }

// The email of the logged-in user, stored in the stock history
private string CurrentUser() => User?.Identity?.Name ?? "unknown";
private static PurchaseOrderDto ToDto(PurchaseOrder o) =>
    new(
        o.Id,
        o.SupplierId,
        o.Supplier?.Name ?? string.Empty,
        o.CreatedAt,
        o.ReceivedAt,
        o.Total,
        o.Status.ToString(),
        o.Items.Select(i => new PurchaseOrderItemDto(
            i.Id,
            i.ProductId,
            i.Product?.Name ?? string.Empty,
            i.Quantity,
            i.ReceivedQuantity,
            i.RemainingQuantity,
            i.UnitCost,
            i.LineTotal
        )).ToList()
    );
}