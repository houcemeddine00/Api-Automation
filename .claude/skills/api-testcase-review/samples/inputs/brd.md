# ShopLite Orders - Business Requirements Document v1.2

## 1. Users and access
- **BR-01** Customers and administrators sign in with email and password. A session expires 30 minutes after sign-in.
- **BR-02** A customer sees only their own orders. An administrator sees all orders.
- **BR-03** Only an administrator can change the status of an order.

## 2. Orders
- **BR-04** A customer places an order with 1 to 20 lines. The quantity of each line is 1 to 99.
- **BR-05** The subtotal is the sum of quantity x unit price. Orders with a subtotal of at least 500.00 get a 10% discount. The total is rounded to 2 decimals. Prices come from the product catalogue, never from the customer.
- **BR-06** Status flow: PENDING -> PAID -> SHIPPED -> DELIVERED. No step can be skipped or reversed.
- Customers can apply one promotional code per order.

## 3. Cancellation
- **BR-07** An order can be cancelled by its owner or an administrator, only while PENDING or PAID.
- **BR-08** A cancellation reason is mandatory, 10 to 250 characters.
- **BR-09** Cancelling a PAID order triggers a refund in the Payment Service. If the refund fails, the order stays PAID and the caller is informed.

## 4. Consultation
- **BR-10** The order list is paginated (20 per page by default, maximum 100) and can be filtered by status.

## 5. Other
- **BR-11** Order pages must respond quickly, even during sales periods.
- **BR-12** Finance receives a monthly sales report. It is produced by the BI tool and is not part of the Orders API.
