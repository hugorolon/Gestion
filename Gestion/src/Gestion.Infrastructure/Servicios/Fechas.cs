namespace Gestion.Infrastructure.Servicios;

/// <summary>
/// Npgsql exige DateTime en UTC para columnas timestamptz.
/// Las fechas que llegan por query string vienen sin zona; aquí se normalizan.
/// </summary>
internal static class Fechas
{
    public static DateTime? Desde(DateTime? fecha) =>
        fecha is null ? null : DateTime.SpecifyKind(fecha.Value, DateTimeKind.Utc);

    /// <summary>Si viene solo la fecha (sin hora), incluye el día completo.</summary>
    public static DateTime? HastaExclusivo(DateTime? fecha)
    {
        if (fecha is null) return null;
        var f = DateTime.SpecifyKind(fecha.Value, DateTimeKind.Utc);
        return f.TimeOfDay == TimeSpan.Zero ? f.AddDays(1) : f;
    }
}
