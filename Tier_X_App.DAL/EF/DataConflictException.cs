namespace Tier_X_App.DAL.EF
{
    // The database refused a change because of a unique index or a foreign key
    public class DataConflictException : Exception
    {
        public DataConflictException(Exception inner)
            : base("The change conflicts with existing data. Refresh and try again", inner)
        {
        }
    }
}
