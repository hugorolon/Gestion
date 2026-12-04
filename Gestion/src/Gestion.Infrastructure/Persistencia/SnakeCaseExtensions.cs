using System.Text;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Persistencia;

/// <summary>
/// Convierte nombres de tablas, columnas, claves e índices a snake_case
/// para poder escribir SQL en PostgreSQL sin comillas (ej.: SELECT razon_social FROM clientes).
/// </summary>
public static class SnakeCaseExtensions
{
    public static void AplicarSnakeCase(this ModelBuilder modelBuilder)
    {
        foreach (var entidad in modelBuilder.Model.GetEntityTypes())
        {
            var tabla = entidad.GetTableName();
            if (tabla is not null)
                entidad.SetTableName(ASnakeCase(tabla));

            foreach (var propiedad in entidad.GetProperties())
            {
                var columna = propiedad.GetColumnName();
                if (columna != "xmin") // columna de sistema usada para concurrencia
                    propiedad.SetColumnName(ASnakeCase(columna));
            }

            foreach (var clave in entidad.GetKeys())
            {
                var nombre = clave.GetName();
                if (nombre is not null) clave.SetName(ASnakeCase(nombre));
            }

            foreach (var fk in entidad.GetForeignKeys())
            {
                var nombre = fk.GetConstraintName();
                if (nombre is not null) fk.SetConstraintName(ASnakeCase(nombre));
            }

            foreach (var indice in entidad.GetIndexes())
            {
                var nombre = indice.GetDatabaseName();
                if (nombre is not null) indice.SetDatabaseName(ASnakeCase(nombre));
            }
        }
    }

    public static string ASnakeCase(string nombre)
    {
        var sb = new StringBuilder(nombre.Length + 8);
        for (var i = 0; i < nombre.Length; i++)
        {
            var c = nombre[i];
            if (char.IsUpper(c))
            {
                var anterior = i > 0 ? nombre[i - 1] : '_';
                var siguienteEsMinuscula = i + 1 < nombre.Length && char.IsLower(nombre[i + 1]);
                if (anterior != '_' && (char.IsLower(anterior) || char.IsDigit(anterior) || (char.IsUpper(anterior) && siguienteEsMinuscula)))
                    sb.Append('_');
                sb.Append(char.ToLowerInvariant(c));
            }
            else
            {
                sb.Append(c);
            }
        }
        return sb.ToString();
    }
}
