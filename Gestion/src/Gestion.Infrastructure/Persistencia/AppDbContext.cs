using Gestion.Domain.Clientes;
using Gestion.Domain.Common;
using Gestion.Domain.Facturacion;
using Gestion.Domain.Stock;
using Gestion.Domain.Usuarios;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Persistencia;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public const string SecuenciaFacturas = "factura_numero_seq";

    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<MovimientoStock> MovimientosStock => Set<MovimientoStock>();
    public DbSet<Factura> Facturas => Set<Factura>();
    public DbSet<FacturaDetalle> FacturaDetalles => Set<FacturaDetalle>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Montos: numeric(18,2) por defecto. Las cantidades se sobrescriben a (18,3) en cada configuración.
        configurationBuilder.Properties<decimal>().HavePrecision(18, 2);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasSequence<long>(SecuenciaFacturas).StartsAt(1).IncrementsBy(1);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Tablas y columnas en snake_case (convención habitual en PostgreSQL).
        modelBuilder.AplicarSnakeCase();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entrada in ChangeTracker.Entries<Entidad>())
        {
            if (entrada.State == EntityState.Modified)
                entrada.Entity.FechaModificacion = DateTime.UtcNow;
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
