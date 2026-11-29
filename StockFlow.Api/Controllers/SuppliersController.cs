using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // only an Admin manages suppliers
public class SuppliersController : ControllerBase
{
    private readonly AppDbContext _db;

    public SuppliersController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/suppliers
    [HttpGet]
    public async Task<ActionResult<List<SupplierDto>>> GetAll()
    {
        return await _db.Suppliers
            .AsNoTracking()
            .OrderBy(s => s.Name)
            .Select(s => new SupplierDto(s.Id, s.Name, s.Email, s.Phone))
            .ToListAsync();
    }

    // GET /api/suppliers/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SupplierDto>> GetById(int id)
    {
        var supplier = await _db.Suppliers.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        if (supplier is null)
            return NotFound();

        return new SupplierDto(supplier.Id, supplier.Name, supplier.Email, supplier.Phone);
    }

    // POST /api/suppliers
    [HttpPost]
    public async Task<ActionResult<SupplierDto>> Create(SupplierRequest request)
    {
        var supplier = new Supplier
        {
            Name = request.Name,
            Email = request.Email,
            Phone = request.Phone
        };

        _db.Suppliers.Add(supplier);
        await _db.SaveChangesAsync();

        var dto = new SupplierDto(supplier.Id, supplier.Name, supplier.Email, supplier.Phone);
        return CreatedAtAction(nameof(GetById), new { id = supplier.Id }, dto);
    }

    // PUT /api/suppliers/5
    [HttpPut("{id:int}")]
    public async Task<ActionResult<SupplierDto>> Update(int id, SupplierRequest request)
    {
        var supplier = await _db.Suppliers.FirstOrDefaultAsync(s => s.Id == id);
        if (supplier is null)
            return NotFound();

        supplier.Name = request.Name;
        supplier.Email = request.Email;
        supplier.Phone = request.Phone;

        await _db.SaveChangesAsync();
        return new SupplierDto(supplier.Id, supplier.Name, supplier.Email, supplier.Phone);
    }

    // DELETE /api/suppliers/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var supplier = await _db.Suppliers.FindAsync(id);
        if (supplier is null)
            return NotFound();

        try
        {
            _db.Suppliers.Remove(supplier);
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("This supplier has purchase orders and cannot be deleted.");
        }

        return NoContent();
    }
}