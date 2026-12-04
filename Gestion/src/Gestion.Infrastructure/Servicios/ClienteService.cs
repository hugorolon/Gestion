using Gestion.Application.Clientes;
using Gestion.Application.Common;
using Gestion.Domain.Clientes;
using Gestion.Infrastructure.Persistencia;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Servicios;

public class ClienteService(AppDbContext db) : IClienteService
{
    public async Task<ResultadoPaginado<ClienteDto>> ListarAsync(string? buscar, bool incluirInactivos, Paginacion paginacion, CancellationToken ct)
    {
        var query = db.Clientes.AsNoTracking();

        if (!incluirInactivos)
            query = query.Where(c => c.Activo);

        if (!string.IsNullOrWhiteSpace(buscar))
        {
            var patron = $"%{buscar.Trim()}%";
            query = query.Where(c => EF.Functions.ILike(c.RazonSocial, patron) || EF.Functions.ILike(c.NumeroDocumento, patron));
        }

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderBy(c => c.RazonSocial)
            .Skip(paginacion.Saltar)
            .Take(paginacion.TamanoValido)
            .Select(c => new ClienteDto(c.Id, c.RazonSocial, c.NumeroDocumento, c.Email, c.Telefono, c.Direccion, c.Activo, c.FechaCreacion))
            .ToListAsync(ct);

        return new ResultadoPaginado<ClienteDto>(items, paginacion.PaginaValida, paginacion.TamanoValido, total);
    }

    public async Task<ClienteDto> ObtenerAsync(int id, CancellationToken ct)
    {
        var cliente = await db.Clientes.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NoEncontradoException("Cliente", id);
        return AMapear(cliente);
    }

    public async Task<ClienteDto> CrearAsync(GuardarClienteDto dto, CancellationToken ct)
    {
        var documento = dto.NumeroDocumento.Trim();
        if (await db.Clientes.AnyAsync(c => c.NumeroDocumento == documento, ct))
            throw new ConflictoException($"Ya existe un cliente con el documento {documento}.");

        var cliente = new Cliente();
        Aplicar(cliente, dto);
        db.Clientes.Add(cliente);
        await db.SaveChangesAsync(ct);
        return AMapear(cliente);
    }

    public async Task<ClienteDto> ActualizarAsync(int id, GuardarClienteDto dto, CancellationToken ct)
    {
        var cliente = await db.Clientes.FindAsync([id], ct) ?? throw new NoEncontradoException("Cliente", id);

        var documento = dto.NumeroDocumento.Trim();
        if (await db.Clientes.AnyAsync(c => c.NumeroDocumento == documento && c.Id != id, ct))
            throw new ConflictoException($"Ya existe otro cliente con el documento {documento}.");

        Aplicar(cliente, dto);
        await db.SaveChangesAsync(ct);
        return AMapear(cliente);
    }

    public async Task DesactivarAsync(int id, CancellationToken ct)
    {
        var cliente = await db.Clientes.FindAsync([id], ct) ?? throw new NoEncontradoException("Cliente", id);
        cliente.Activo = false;
        await db.SaveChangesAsync(ct);
    }

    private static void Aplicar(Cliente c, GuardarClienteDto dto)
    {
        c.RazonSocial = dto.RazonSocial.Trim();
        c.NumeroDocumento = dto.NumeroDocumento.Trim();
        c.Email = dto.Email?.Trim();
        c.Telefono = dto.Telefono?.Trim();
        c.Direccion = dto.Direccion?.Trim();
    }

    private static ClienteDto AMapear(Cliente c) =>
        new(c.Id, c.RazonSocial, c.NumeroDocumento, c.Email, c.Telefono, c.Direccion, c.Activo, c.FechaCreacion);
}
