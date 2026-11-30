using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // every method below needs a logged-in user
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _db;

    public CategoriesController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/categories (any logged-in user)
    [HttpGet]
    public async Task<ActionResult<List<CategoryDto>>> GetAll()
    {
        var categories = await _db.Categories
            .AsNoTracking()
            .Select(c => new CategoryDto(c.Id, c.Name))
            .ToListAsync();

        return categories;
    }

    // POST /api/categories (Admin only)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CategoryDto>> Create(CreateCategoryRequest request)
    {
        var category = new Category { Name = request.Name };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync();

        var dto = new CategoryDto(category.Id, category.Name);
        return CreatedAtAction(nameof(GetAll), dto);
    }

    // PUT /api/categories/5 (Admin only)
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CategoryDto>> Update(
        int id,
        CreateCategoryRequest request)
    {
        var category = await _db.Categories.FindAsync(id);

        if (category is null)
            return NotFound();

        var name = request.Name.Trim();

        var normalizedName = name.ToUpperInvariant();

        var exists = await _db.Categories.AnyAsync(c =>
            c.Id != id && c.NormalizedName == normalizedName);

        if (exists)
            return Conflict("A category with this name already exists.");

        category.Name = name;

        await _db.SaveChangesAsync();

        return new CategoryDto(category.Id, category.Name);
    }
    // DELETE /api/categories/5 (Admin only)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await _db.Categories.FindAsync(id);

        if (category is null)
            return NotFound();

        var hasProducts = await _db.Products
            .AnyAsync(p => p.CategoryId == id);

        if (hasProducts)
            return Conflict(
                "This category cannot be deleted because it has products assigned to it. Reassign those products first.");

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}