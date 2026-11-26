using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/products
    [HttpGet]
    public async Task<ActionResult<List<ProductDto>>> GetAll()
    {
        var products = await _db.Products
            .Include(p => p.Category)
            .AsNoTracking()
            .ToListAsync();

        return products.Select(ToDto).ToList();
    }

    // GET /api/products/low-stock
    [HttpGet("low-stock")]
    public async Task<ActionResult<List<ProductDto>>> GetLowStock()
    {
        var products = await _db.Products
            .Include(p => p.Category)
            .AsNoTracking()
            .Where(p => p.Quantity <= p.MinStockLevel)
            .OrderBy(p => p.Quantity)
            .ToListAsync();

        return products.Select(ToDto).ToList();
    }

    // GET /api/products/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> GetById(int id)
    {
        var product = await _db.Products
            .Include(p => p.Category)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product is null)
            return NotFound();

        return ToDto(product);
    }

    // POST /api/products
    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(CreateProductRequest request)
    {
        var category = await _db.Categories.FindAsync(request.CategoryId);
        if (category is null)
            return BadRequest("Category does not exist.");

        var skuExists = await _db.Products.AnyAsync(p => p.Sku == request.Sku);
        if (skuExists)
            return Conflict("A product with this SKU already exists.");

        var product = new Product
        {
            Name = request.Name,
            Sku = request.Sku,
            Price = request.Price,
            Quantity = request.Quantity,
            MinStockLevel = request.MinStockLevel,
            CategoryId = request.CategoryId,
            Category = category
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = product.Id }, ToDto(product));
    }

    // DELETE /api/products/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null)
            return NotFound();

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    // Converts an entity into the DTO that goes out to the client
    private static ProductDto ToDto(Product p) =>
        new(p.Id, p.Name, p.Sku, p.Price, p.Quantity, p.MinStockLevel,
            p.IsLowStock, p.CategoryId, p.Category?.Name);
}