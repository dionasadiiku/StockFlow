using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Data;

public class AppDbContext : IdentityDbContext<ApplicationUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<PurchaseOrderItem> PurchaseOrderItems => Set<PurchaseOrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Configures the Identity tables (users, roles). Must be called first.
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Category>(entity =>
        {
             entity.Property(c => c.Name)
                .IsRequired()
                .HasMaxLength(100);

             // PostgreSQL generates this value automatically from Name.
             entity.Property(c => c.NormalizedName)
                 .HasMaxLength(100)
                 .HasComputedColumnSql(
                      "upper(btrim(\"Name\"))",
                       stored: true);

             // Prevent duplicate category names, ignoring case and outer spaces.
             entity.HasIndex(c => c.NormalizedName)
            .IsUnique();
          });
        modelBuilder.Entity<Product>(entity =>
        {
            entity.Property(p => p.Name).IsRequired().HasMaxLength(200);
            entity.Property(p => p.Sku).IsRequired().HasMaxLength(50);
            entity.HasIndex(p => p.Sku).IsUnique();
            entity.Property(p => p.Price).HasPrecision(18, 2);

            entity.HasOne(p => p.Category)
                  .WithMany(c => c.Products)
                  .HasForeignKey(p => p.CategoryId);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.Property(o => o.CustomerName).IsRequired().HasMaxLength(200);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.Property(i => i.UnitPrice).HasPrecision(18, 2);

            entity.HasOne(i => i.Order)
                  .WithMany(o => o.Items)
                  .HasForeignKey(i => i.OrderId);

            // A product that appears in orders cannot be deleted
            entity.HasOne(i => i.Product)
                  .WithMany()
                  .HasForeignKey(i => i.ProductId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StockMovement>(entity =>
        {
            // Stored as text (for example "Sale") so the table is easy to read
            entity.Property(m => m.Type).HasConversion<string>().HasMaxLength(30);
            entity.Property(m => m.Note).HasMaxLength(300);
            entity.Property(m => m.UserEmail).IsRequired().HasMaxLength(256);

            // Deleting a product also deletes its history
            entity.HasOne(m => m.Product)
                  .WithMany()
                  .HasForeignKey(m => m.ProductId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(m => m.Order)
                  .WithMany()
                  .HasForeignKey(m => m.OrderId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(m => m.CreatedAt);
        });

        modelBuilder.Entity<Supplier>(entity =>
        {
            entity.Property(s => s.Name).IsRequired().HasMaxLength(200);
            entity.Property(s => s.Email).HasMaxLength(256);
            entity.Property(s => s.Phone).HasMaxLength(50);
        });

        modelBuilder.Entity<PurchaseOrder>(entity =>
        {
            entity.Property(o => o.Status).HasConversion<string>().HasMaxLength(20);

            // A supplier that has purchase orders cannot be deleted
            entity.HasOne(o => o.Supplier)
                  .WithMany()
                  .HasForeignKey(o => o.SupplierId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PurchaseOrderItem>(entity =>
        {
            entity.Property(i => i.UnitCost).HasPrecision(18, 2);

            entity.HasOne(i => i.PurchaseOrder)
                  .WithMany(o => o.Items)
                  .HasForeignKey(i => i.PurchaseOrderId);

            entity.HasOne(i => i.Product)
                  .WithMany()
                  .HasForeignKey(i => i.ProductId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }
}