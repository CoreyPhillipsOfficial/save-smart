# Save Smart

A 2023 collaborative prototype for tracking savings goals. It uses Express, Handlebars, Sequelize, and MySQL.

## What it includes

- Account registration and sign-in.
- Savings goal creation and goal views.
- A balance update screen.

This remains a prototype. Goal balance updates now validate input and are scoped to the signed-in user's goals. Review the rest of the app before production use.

## Run locally

1. Create a dedicated MySQL database named `saveSmart_db`.
2. Clone the repository and install dependencies:

   ~~~bash
   git clone https://github.com/CoreyPhillipsOfficial/save-smart.git
   cd save-smart
   npm install
   ~~~

3. Create a `.env` file in the repository root with these values for your local database:

   ~~~text
   DB_NAME=saveSmart_db
   DB_USERNAME=your_mysql_user
   DB_PASSWORD=your_mysql_password
   SESSION_SECRET=choose_a_long_random_value
   ~~~

4. Run `npm start` and open `http://localhost:3001`.

The included `config/schema.sql` drops any existing database named `saveSmart_db`. Review it before running it.

## Checks

Run `npm test` for the goal balance regression tests.

## Contributors

This was a team project. See the [repository contributors](https://github.com/CoreyPhillipsOfficial/save-smart/graphs/contributors) for the full history.

## License

MIT. See [LICENSE](LICENSE).
