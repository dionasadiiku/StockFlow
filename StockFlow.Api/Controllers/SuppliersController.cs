using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Data;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // Only an Admin manages suppliers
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
            .Select(s => new SupplierDto(
                s.Id,
                s.Name,
                s.ContactPerson,
                s.Email,
                s.Phone,
                s.Address))
            .ToListAsync();
    }

    // GET /api/suppliers/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SupplierDto>> GetById(int id)
    {
        var supplier = await _db.Suppliers
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id);

        if (supplier is null)
            return NotFound();

        return new SupplierDto(
            supplier.Id,
            supplier.Name,
            supplier.ContactPerson,
            supplier.Email,
            supplier.Phone,
            supplier.Address);
    }

    // POST /api/suppliers
    [HttpPost]
    public async Task<ActionResult<SupplierDto>> Create(SupplierRequest request)
    {
        var name = request.Name.Trim();

        var exists = await _db.Suppliers.AnyAsync(s =>
            s.Name.Trim().ToLower() == name.ToLower());

        if (exists)
            return Conflict("A supplier with this name already exists.");

        var supplier = new Supplier
        {
            Name = name,
            ContactPerson = request.ContactPerson,
            Email = request.Email,
            Phone = request.Phone,
            Address = request.Address
        };

        _db.Suppliers.Add(supplier);
        await _db.SaveChangesAsync();

        var dto = new SupplierDto(
            supplier.Id,
            supplier.Name,
            supplier.ContactPerson,
            supplier.Email,
            supplier.Phone,
            supplier.Address);

        return CreatedAtAction(nameof(GetById), new { id = supplier.Id }, dto);
    }

    // PUT /api/suppliers/5
    [HttpPut("{id:int}")]
    public async Task<ActionResult<SupplierDto>> Update(int id, SupplierRequest request)
    {
        var supplier = await _db.Suppliers.FirstOrDefaultAsync(s => s.Id == id);

        if (supplier is null)
            return NotFound();

        var name = request.Name.Trim();

        var exists = await _db.Suppliers.AnyAsync(s =>
            s.Id != id &&
            s.Name.Trim().ToLower() == name.ToLower());

        if (exists)
            return Conflict("A supplier with this name already exists.");

        supplier.Name = name;
        supplier.ContactPerson = request.ContactPerson;
        supplier.Email = request.Email;
        supplier.Phone = request.Phone;
        supplier.Address = request.Address;

        await _db.SaveChangesAsync();

        return new SupplierDto(
            supplier.Id,
            supplier.Name,
            supplier.ContactPerson,
            supplier.Email,
            supplier.Phone,
            supplier.Address);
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