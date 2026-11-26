using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using StockFlow.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// Register the database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Enable controllers and the OpenAPI document
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// The test page is only available while developing
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();
app.MapControllers();

app.Run();