namespace Tier_X_App.DAL.Storage
{
    public class ProductImageStore : IProductImageStore
    {
        private const string Folder = "products";
        private readonly string _root;

        public ProductImageStore(string root)
        {
            _root = root;
        }

        public async Task<string> Save(byte[] content, string extension)
        {
            Directory.CreateDirectory(Path.Combine(_root, Folder));

            var name = $"{Guid.NewGuid():N}{extension}";
            await File.WriteAllBytesAsync(Path.Combine(_root, Folder, name), content);
            return $"{Folder}/{name}";
        }
    }
}
