using Gestion.Domain.Common;

namespace Gestion.Domain.Usuarios;

public static class Roles
{
    public const string Admin = "Admin";
    public const string Vendedor = "Vendedor";
    public const string Deposito = "Deposito";

    public static readonly string[] Todos = [Admin, Vendedor, Deposito];
}

public class Usuario : Entidad
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Rol { get; set; } = Roles.Vendedor;
    public bool Activo { get; set; } = true;
}
