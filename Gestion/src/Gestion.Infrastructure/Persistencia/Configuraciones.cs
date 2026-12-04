using Gestion.Domain.Clientes;
using Gestion.Domain.Facturacion;
using Gestion.Domain.Stock;
using Gestion.Domain.Usuarios;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Gestion.Infrastructure.Persistencia;

public class ClienteConfiguracion : IEntityTypeConfiguration<Cliente>
{
    public void Configure(EntityTypeBuilder<Cliente> b)
    {
        b.ToTable("clientes");
        b.Property(x => x.RazonSocial).HasMaxLength(200).IsRequired();
        b.Property(x => x.NumeroDocumento).HasMaxLength(30).IsRequired();
        b.Property(x => x.Email).HasMaxLength(150);
        b.Property(x => x.Telefono).HasMaxLength(30);
        b.Property(x => x.Direccion).HasMaxLength(250);
        b.HasIndex(x => x.NumeroDocumento).IsUnique();
        b.HasIndex(x => x.RazonSocial);
    }
}

public class ProductoConfiguracion : IEntityTypeConfiguration<Producto>
{
    public void Configure(EntityTypeBuilder<Producto> b)
    {
        b.ToTable("productos");
        b.Property(x => x.Codigo).HasMaxLength(50).IsRequired();
        b.Property(x => x.Descripcion).HasMaxLength(200).IsRequired();
        b.Property(x => x.PorcentajeIva).HasPrecision(5, 2);
        b.Property(x => x.StockActual).HasPrecision(18, 3);
        b.Property(x => x.StockMinimo).HasPrecision(18, 3);

        // Concurrencia optimista con la columna de sistema xmin de PostgreSQL.
        b.Property(x => x.Version).IsRowVersion().HasColumnName("xmin");

        b.Ignore(x => x.BajoMinimo);
        b.HasIndex(x => x.Codigo).IsUnique();
        b.HasIndex(x => x.Descripcion);
    }
}

public class MovimientoStockConfiguracion : IEntityTypeConfiguration<MovimientoStock>
{
    public void Configure(EntityTypeBuilder<MovimientoStock> b)
    {
        b.ToTable("movimientos_stock");
        b.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.Cantidad).HasPrecision(18, 3);
        b.Property(x => x.StockResultante).HasPrecision(18, 3);
        b.Property(x => x.Motivo).HasMaxLength(250);
        b.Property(x => x.Referencia).HasMaxLength(100);

        b.HasOne(x => x.Producto)
            .WithMany(p => p.Movimientos)
            .HasForeignKey(x => x.ProductoId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.ProductoId, x.FechaCreacion });
    }
}

public class FacturaConfiguracion : IEntityTypeConfiguration<Factura>
{
    public void Configure(EntityTypeBuilder<Factura> b)
    {
        b.ToTable("facturas");
        b.Property(x => x.Serie).HasMaxLength(20).IsRequired();
        b.Property(x => x.Numero).HasDefaultValueSql($"nextval('{AppDbContext.SecuenciaFacturas}')");
        b.Property(x => x.Estado).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.Observacion).HasMaxLength(500);
        b.Property(x => x.MotivoAnulacion).HasMaxLength(250);
        b.Ignore(x => x.NumeroComprobante);

        b.HasOne(x => x.Cliente)
            .WithMany()
            .HasForeignKey(x => x.ClienteId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasMany(x => x.Detalles)
            .WithOne(d => d.Factura)
            .HasForeignKey(d => d.FacturaId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasIndex(x => new { x.Serie, x.Numero }).IsUnique();
        b.HasIndex(x => x.Fecha);
    }
}

public class FacturaDetalleConfiguracion : IEntityTypeConfiguration<FacturaDetalle>
{
    public void Configure(EntityTypeBuilder<FacturaDetalle> b)
    {
        b.ToTable("factura_detalles");
        b.Property(x => x.Descripcion).HasMaxLength(200).IsRequired();
        b.Property(x => x.Cantidad).HasPrecision(18, 3);
        b.Property(x => x.PrecioUnitario).HasPrecision(18, 4);
        b.Property(x => x.PorcentajeIva).HasPrecision(5, 2);
        b.Ignore(x => x.Total);

        b.HasOne(x => x.Producto)
            .WithMany()
            .HasForeignKey(x => x.ProductoId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class UsuarioConfiguracion : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> b)
    {
        b.ToTable("usuarios");
        b.Property(x => x.NombreUsuario).HasMaxLength(50).IsRequired();
        b.Property(x => x.NombreCompleto).HasMaxLength(150).IsRequired();
        b.Property(x => x.PasswordHash).IsRequired();
        b.Property(x => x.Rol).HasMaxLength(20).IsRequired();
        b.HasIndex(x => x.NombreUsuario).IsUnique();
    }
}
