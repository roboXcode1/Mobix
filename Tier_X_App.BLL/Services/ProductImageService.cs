using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Storage;

namespace Tier_X_App.BLL.Services
{
    public class ProductImageService : IProductImageService
    {
        private readonly IProductImageStore _store;

        public ProductImageService(IProductImageStore store)
        {
            _store = store;
        }

        public async Task<string> Upload(Stream content, long length)
        {
            if (length <= 0)
                throw new BadRequestException("The image file is empty");
            if (length > BusinessLimits.MaxImageBytes)
                throw new BadRequestException($"The image cannot be larger than {BusinessLimits.MaxImageBytes / 1024 / 1024} MB");

            var bytes = new byte[length];
            await content.ReadExactlyAsync(bytes);

            var extension = DetectType(bytes)
                ?? throw new BadRequestException("Only JPG, PNG and WebP images can be uploaded");

            return $"/api/uploads/{await _store.Save(bytes, extension)}";
        }

        // Reads the file's own signature: its name and declared type can say anything
        private static string? DetectType(ReadOnlySpan<byte> bytes)
        {
            if (bytes.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
                return ".jpg";
            if (bytes.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
                return ".png";
            if (bytes.Length >= 12 && bytes.StartsWith("RIFF"u8) && bytes.Slice(8, 4).SequenceEqual("WEBP"u8))
                return ".webp";

            return null;
        }
    }
}
