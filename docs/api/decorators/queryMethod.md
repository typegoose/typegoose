---
id: query-method
title: '@queryMethod'
---

**Typings:**

```ts
function queryMethod<QueryHelpers, U extends AnyParamConstructor<any>>(
  func: (this: QueryHelperThis<U, QueryHelpers>, ...params: any[]) => Query<any, any>
): ClassDecorator
```

**Parameters:**

| Name                                                        |                                      Type                                       | Description                           |
| :---------------------------------------------------------- | :-----------------------------------------------------------------------------: | :------------------------------------ |
| `func` <span class="badge badge--secondary">Required</span> | `(this: QueryHelperThis<U, QueryHelpers>, ...params: any[]) => Query<any, any>` | The Function to add as a Query Method |

`@queryMethod` is used to add [Custom Query Methods](https://thecodebarbarian.com/mongoose-custom-query-methods).

**`func` Parameters:**

| Name               |                Type                | Description                                               |
| :----------------- | :--------------------------------: | :-------------------------------------------------------- |
| `this`             | `QueryHelperThis<U, QueryHelpers>` | The Current Query, with Query Helpers available           |
| `...params`        |              `any[]`               | Extra Parameters defined by the Query Helper to be added  |
| `=>` (Return Type) |          `mongoose.Query`          | A Mongoose Query has to be returned from the Query Helper |

:::warning
A Named function has do be used, it also cannot be a Arrow-Function (`() => any`), because the Query can only be accessed with `this` and a name has to be supplied to be callable later on. (see Example below)
:::

## Example

```ts
import { types } from "@typegoose/typegoose";

// an interface is needed to add query-function types to the class
interface QueryHelpers {
  // use the actual function types dynamically
  findByName: types.AsQueryMethod<typeof findByName>;
  // the same can be done with other functions (not listed in this example)
  findByLastname: types.AsQueryMethod<typeof findByLastname>;
}

function findByName(this: types.QueryHelperThis<typeof Person, QueryHelpers>, name: string) {
  return this.find({ name }); // it is important to not do a "await" and ".exec"
}
@queryMethod(findByName)
class Person {
  @prop({ required: true })
  public name: string;
}
const PersonModel = getModelForClass<typeof Person, QueryHelpers>(Person);

// thanks to "QueryHelpers" the function "findByName" should exist here and return the correct type
const docs: types.DocumentType<Person>[] = await PersonModel.find()
  .findByName('hello')
  .orFail()
  .exec();
```

### With Inheritance

When extending a class that already defines `@queryMethod`s, parameterize the `QueryHelpers` interface and helper functions with the model constructor and helper type using TypeScript 4.7+ instantiation expressions (`typeof fn<U, QH>`), so base helpers preserve the derived model and extended helpers across chained calls:

```ts
import { types } from '@typegoose/typegoose';

interface BaseQueryHelpers<
  U extends types.AnyParamConstructor<PersonBase> = typeof PersonBase,
  QH = BaseQueryHelpers<any, any>,
> {
  findByName: types.AsQueryMethod<typeof findByName<U, QH>>;
}

function findByName<U extends types.AnyParamConstructor<PersonBase>, QH>(
  this: types.QueryHelperThis<U, QH>,
  name: string
) {
  return this.find({ name });
}

@queryMethod(findByName)
class PersonBase {
  @prop({ required: true })
  public name: string;
}

interface EmployeeQueryHelpers<
  U extends types.AnyParamConstructor<Employee> = typeof Employee,
  QH = EmployeeQueryHelpers<any, any>,
> extends BaseQueryHelpers<U, QH> {
  findByRole: types.AsQueryMethod<typeof findByRole<U, QH>>;
}

function findByRole<U extends types.AnyParamConstructor<Employee>, QH>(
  this: types.QueryHelperThis<U, QH>,
  role: string
) {
  return this.find({ role });
}

@queryMethod(findByRole)
class Employee extends PersonBase {
  @prop({ required: true })
  public role: string;
}

interface EmployeeHelpers extends EmployeeQueryHelpers<typeof Employee, EmployeeHelpers> {}
const EmployeeModel = getModelForClass<typeof Employee, EmployeeHelpers>(Employee);

const employees: types.DocumentType<Employee, EmployeeHelpers>[] = await EmployeeModel.find()
  .findByName('hello')
  .findByRole('engineer')
  .orFail()
  .exec();
```
