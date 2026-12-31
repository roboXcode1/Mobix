namespace Tier_X_App.BLL.Services
{
    public interface IProductImageService
    {
        Task<string> Upload(Stream content, long length);
    }
}
