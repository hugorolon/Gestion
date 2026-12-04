using Gestion.Application.Auth;
using Gestion.Application.Clientes;
using Gestion.Application.Facturacion;
using Gestion.Application.Stock;
using Gestion.Infrastructure.Persistencia;
using Gestion.Infrastructure.Servicios;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Gestion.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfraestructura(this IServiceCollection services, IConfiguration configuration)
    {
        var cadena = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default en la configuración.");

        services.AddDbContext<AppDbContext>(opciones => opciones.UseNpgsql(cadena));

        services.Configure<FacturacionOptions>(configuration.GetSection(FacturacionOptions.Seccion));

        services.AddScoped<IClienteService, ClienteService>();
        services.AddScoped<IProductoService, ProductoService>();
        services.AddScoped<IStockService, StockService>();
        services.AddScoped<IFacturaService, FacturaService>();
        services.AddScoped<IAuthService, AuthService>();

        return services;
    }
}
