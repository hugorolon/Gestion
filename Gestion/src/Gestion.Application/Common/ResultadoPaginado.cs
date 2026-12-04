namespace Gestion.Application.Common;

public record ResultadoPaginado<T>(IReadOnlyList<T> Items, int Pagina, int TamanoPagina, int Total)
{
    public int TotalPaginas => (int)Math.Ceiling(Total / (double)TamanoPagina);
}

public record Paginacion(int Pagina = 1, int TamanoPagina = 20)
{
    public int PaginaValida => Pagina < 1 ? 1 : Pagina;
    public int TamanoValido => TamanoPagina is < 1 or > 200 ? 20 : TamanoPagina;
    public int Saltar => (PaginaValida - 1) * TamanoValido;
}
