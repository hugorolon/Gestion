using Gestion.Application.Auth;
using Gestion.Application.Common;
using Gestion.Domain.Common;
using Gestion.Domain.Usuarios;
using Gestion.Infrastructure.Persistencia;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Servicios;

public class AuthService(AppDbContext db, ITokenService tokens) : IAuthService
{
    private readonly PasswordHasher<Usuario> _hasher = new();

    public async Task<TokenDto> LoginAsync(LoginDto dto, CancellationToken ct)
    {
        var nombre = Normalizar(dto.NombreUsuario);
        var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.NombreUsuario == nombre && u.Activo, ct);

        // Mismo mensaje para usuario inexistente y contraseña incorrecta (no revelar cuál falló).
        const string error = "Usuario o contraseña incorrectos.";
        if (usuario is null)
            throw new NoAutorizadoException(error);

        var resultado = _hasher.VerifyHashedPassword(usuario, usuario.PasswordHash, dto.Password);
        if (resultado == PasswordVerificationResult.Failed)
            throw new NoAutorizadoException(error);

        if (resultado == PasswordVerificationResult.SuccessRehashNeeded)
        {
            usuario.PasswordHash = _hasher.HashPassword(usuario, dto.Password);
            await db.SaveChangesAsync(ct);
        }

        var usuarioDto = AMapear(usuario);
        var (token, expira) = tokens.Generar(usuarioDto);
        return new TokenDto(token, expira, usuarioDto);
    }

    public Task<bool> ExistenUsuariosAsync(CancellationToken ct) => db.Usuarios.AnyAsync(ct);

    public async Task<UsuarioDto> RegistrarAsync(RegistrarUsuarioDto dto, bool forzarAdmin, CancellationToken ct)
    {
        var rol = forzarAdmin ? Roles.Admin : dto.Rol;
        if (!Roles.Todos.Contains(rol))
            throw new ReglaNegocioException($"Rol inválido. Valores permitidos: {string.Join(", ", Roles.Todos)}.");

        var nombre = Normalizar(dto.NombreUsuario);
        if (await db.Usuarios.AnyAsync(u => u.NombreUsuario == nombre, ct))
            throw new ConflictoException($"El usuario '{nombre}' ya existe.");

        var usuario = new Usuario
        {
            NombreUsuario = nombre,
            NombreCompleto = dto.NombreCompleto.Trim(),
            Rol = rol
        };
        usuario.PasswordHash = _hasher.HashPassword(usuario, dto.Password);

        db.Usuarios.Add(usuario);
        await db.SaveChangesAsync(ct);
        return AMapear(usuario);
    }

    public async Task<IReadOnlyList<UsuarioDto>> ListarAsync(CancellationToken ct) =>
        await db.Usuarios.AsNoTracking()
            .OrderBy(u => u.NombreUsuario)
            .Select(u => new UsuarioDto(u.Id, u.NombreUsuario, u.NombreCompleto, u.Rol, u.Activo))
            .ToListAsync(ct);

    private static string Normalizar(string nombreUsuario) => nombreUsuario.Trim().ToLowerInvariant();

    private static UsuarioDto AMapear(Usuario u) => new(u.Id, u.NombreUsuario, u.NombreCompleto, u.Rol, u.Activo);
}
