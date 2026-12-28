namespace Tier_X_App.DAL.Repositories
{
    public interface IUnitOfWork
    {
        // Runs the work in one transaction: an exception undoes all of it
        Task InTransaction(Func<Task> work);
    }
}
