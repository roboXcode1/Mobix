namespace Tier_X_App.DAL.Storage
{
    public interface IProductImageStore
    {
        // Saves the picture under a new name and returns its path inside the uploads folder
        Task<string> Save(byte[] content, string extension);
    }
}
