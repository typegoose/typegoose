/* eslint-disable @typescript-eslint/no-unused-vars */
import { expect } from 'tstyche';
import * as typegoose from '../../../src/typegoose';
import { isDocument, isRefType, prop } from '../../../src/typegoose';
import { BeAnObject, IObjectWithTypegooseFunction } from '../../../src/types';

// decorators return type
expect(typegoose.prop()).type.toBe<PropertyDecorator>();
expect(typegoose.index({})).type.toBe<ClassDecorator>();
expect(typegoose.modelOptions({})).type.toBe<ClassDecorator>();
expect(typegoose.plugin(() => void 0)).type.toBe<ClassDecorator>();
expect(typegoose.pre('save', () => void 0)).type.toBe<ClassDecorator>();
expect(typegoose.post('save', () => void 0)).type.toBe<ClassDecorator>();
expect(
  typegoose.queryMethod(function () {
    return this;
  })
).type.toBe<ClassDecorator>();

// non mongoose related function return types
expect(typegoose.setGlobalOptions({})).type.toBe<void>();
expect(typegoose.setLogLevel('DEBUG')).type.toBe<void>();

// mongoose related function return types
class TestClass {
  @prop()
  public dummy?: string;
}

const TestClassModel = typegoose.getModelForClass(TestClass);

expect(typegoose.getModelForClass(TestClass)).type.toBe<typegoose.ReturnModelType<typeof TestClass>>();
expect(typegoose.getDiscriminatorModelForClass(TestClassModel, TestClass)).type.toBe<typegoose.ReturnModelType<typeof TestClass>>();
expect(typegoose.buildSchema(TestClass)).type.toBe<typegoose.mongoose.Schema<typegoose.DocumentType<InstanceType<typeof TestClass>>>>();
expect(typegoose.addModelToTypegoose(TestClassModel, TestClass)).type.toBe<typegoose.ReturnModelType<typeof TestClass>>();

function testAutoInferRef() {
  class AutoObjectId {
    public _id!: typegoose.mongoose.Types.ObjectId;
  }

  class AutoString {
    public _id!: string;
  }

  class AutoNumber {
    public _id!: number;
  }

  class AutoBuffer {
    public _id!: typegoose.mongoose.Types.Buffer;
  }

  class AutoRef {
    @typegoose.prop()
    public objectid: typegoose.Ref<AutoObjectId>;

    @typegoose.prop()
    public string: typegoose.Ref<AutoString>;

    @typegoose.prop()
    public number: typegoose.Ref<AutoNumber>;

    @typegoose.prop()
    public buffer: typegoose.Ref<AutoBuffer>;
  }

  const AutoRefModel = typegoose.getModelForClass(AutoRef);
  const doc = new AutoRefModel({});

  expect(doc.objectid).type.toBe<typegoose.Ref<AutoObjectId, typegoose.mongoose.Types.ObjectId>>();
  expect(doc.string).type.toBe<typegoose.Ref<AutoString, string>>();
  expect(doc.number).type.toBe<typegoose.Ref<AutoNumber, number>>();
  expect(doc.buffer).type.toBe<typegoose.Ref<AutoBuffer, typegoose.mongoose.Types.Buffer>>();

  if (isDocument(doc.objectid)) {
    expect(doc.objectid).type.toBe<typegoose.DocumentType<AutoObjectId>>();
  } else {
    expect(doc.objectid).type.toBe<typegoose.mongoose.Types.ObjectId>();
  }

  if (isDocument(doc.string)) {
    expect(doc.string).type.toBe<typegoose.DocumentType<AutoString>>();
  } else {
    expect(doc.string).type.toBe<string>();
  }

  if (isDocument(doc.number)) {
    expect(doc.number).type.toBe<typegoose.DocumentType<AutoNumber>>();
  } else {
    expect(doc.number).type.toBe<number>();
  }

  if (isDocument(doc.buffer)) {
    expect(doc.buffer).type.toBe<typegoose.DocumentType<AutoBuffer>>();
  } else {
    expect(doc.buffer).type.toBe<typegoose.mongoose.Types.Buffer>();
  }
}

testAutoInferRef();

async function typeguards() {
  class TypeguardsClass {
    @typegoose.prop()
    public refObjectId?: typegoose.Ref<TypeguardsClass>;

    @typegoose.prop()
    public refString?: typegoose.Ref<TypeguardsClass, string>;

    @typegoose.prop()
    public refObjectIdArray?: typegoose.Ref<TypeguardsClass>[];

    @typegoose.prop()
    public refStringArray?: typegoose.Ref<TypeguardsClass, string>[];
  }

  const TypeguardsClassModel = typegoose.getModelForClass(TypeguardsClass);

  const someNewDoc = new TypeguardsClassModel();

  // top-level tests
  {
    if (typegoose.isDocument(someNewDoc)) {
      expect(someNewDoc).type.toBeAssignableTo<typegoose.DocumentType<TypeguardsClass>>();
    } else {
      // this type is currently wrong, typescript cannot remove the case because the input is not restricted enough
      expect<never>().type.toBeAssignableFrom(someNewDoc);
    }

    if (typegoose.isRefType(someNewDoc, typegoose.mongoose.Types.ObjectId)) {
      // this should never happen at runtime, but I don't know the proper types to set for "isRefType", and so invalid types are here
    } else {
      // same here
    }
  }

  // nested tests
  {
    // isDocument
    {
      if (typegoose.isDocument(someNewDoc.refObjectId)) {
        expect(someNewDoc.refObjectId).type.toBe<typegoose.DocumentType<TypeguardsClass>>();
      } else {
        expect(someNewDoc.refObjectId).type.toBe<typegoose.mongoose.Types.ObjectId | undefined>();
      }

      if (typegoose.isDocument(someNewDoc.refString)) {
        expect(someNewDoc.refString).type.toBeAssignableTo<typegoose.DocumentType<TypeguardsClass>>();
      } else {
        expect(someNewDoc.refString).type.toBe<string | undefined>();
      }
    }

    // isDocumentArray
    {
      if (typegoose.isDocumentArray(someNewDoc.refObjectIdArray)) {
        expect(someNewDoc.refObjectIdArray).type.toBe<typegoose.DocumentType<TypeguardsClass>[]>();
      } else {
        // currently has to be multiple "| undefined" because of https://github.com/typegoose/typegoose/issues/730
        expect(someNewDoc.refObjectIdArray).type.toBe<typegoose.Ref<TypeguardsClass, typegoose.mongoose.Types.ObjectId>[] | undefined>();
      }

      if (typegoose.isDocumentArray(someNewDoc.refStringArray)) {
        expect(someNewDoc.refStringArray).type.toBe<typegoose.DocumentType<TypeguardsClass>[]>();
      } else {
        expect(someNewDoc.refStringArray).type.toBe<typegoose.Ref<TypeguardsClass, string>[] | undefined>();
      }
    }

    // isRefType
    {
      if (typegoose.isRefType(someNewDoc.refObjectId, typegoose.mongoose.Types.ObjectId)) {
        expect(someNewDoc.refObjectId).type.toBe<typegoose.mongoose.Types.ObjectId>();
      } else {
        expect(someNewDoc.refObjectId).type.toBe<typegoose.DocumentType<TypeguardsClass> | undefined>();
      }

      if (typegoose.isRefType(someNewDoc.refString, String)) {
        expect(someNewDoc.refString).type.toBe<string>();
      } else {
        expect(someNewDoc.refString).type.toBe<typegoose.DocumentType<TypeguardsClass> | undefined>();
      }
    }

    // isRefTypeArray
    {
      if (typegoose.isRefTypeArray(someNewDoc.refObjectIdArray, typegoose.mongoose.Types.ObjectId)) {
        expect(someNewDoc.refObjectIdArray).type.toBe<typegoose.mongoose.Types.ObjectId[]>();
      } else {
        // currently has to be multiple "| undefined" because of https://github.com/typegoose/typegoose/issues/730
        expect(someNewDoc.refObjectIdArray).type.toBe<typegoose.Ref<TypeguardsClass, typegoose.mongoose.Types.ObjectId>[] | undefined>();
      }

      if (typegoose.isRefTypeArray(someNewDoc.refStringArray, String)) {
        expect(someNewDoc.refStringArray).type.toBe<string[]>();
      } else {
        expect(someNewDoc.refStringArray).type.toBe<typegoose.Ref<TypeguardsClass, string>[] | undefined>();
      }
    }
  }

  const someFoundDoc = await TypeguardsClassModel.findOne().exec();

  // top-level tests
  {
    if (typegoose.isDocument(someFoundDoc)) {
      expect(someFoundDoc).type.toBeAssignableTo<typegoose.DocumentType<TypeguardsClass>>();
    } else {
      // this type is currently wrong, typescript cannot remove the case because the input is not restricted enough
      expect(someFoundDoc).type.toBeAssignableTo<unknown>();
    }

    if (typegoose.isRefType(someFoundDoc, typegoose.mongoose.Types.ObjectId)) {
      // this should never happen at runtime, but I don't know the proper types to set for "isRefType", and so invalid types are here
    } else {
      // same here
    }
  }

  // test primitives
  isDocument(null);
  isDocument(undefined);
  isDocument('string');
  isRefType(null, String);
  isRefType(undefined, String);
  isRefType('string', String);

  // test errors
  expect<Parameters<typeof isDocument>[0]>().type.not.toBeAssignableFrom({});
}

typeguards();

async function testDocumentType() {
  type DefaultIdVirtual = typegoose.mongoose.DefaultIdVirtual;

  const someNewDoc = new TestClassModel();

  expect(someNewDoc).type.toBe<
    typegoose.mongoose.HydratedDocument<TestClass, IObjectWithTypegooseFunction & DefaultIdVirtual, BeAnObject, DefaultIdVirtual>
  >();

  const someCreatedDoc = await TestClassModel.create({});

  expect(someCreatedDoc).type.toBe<
    typegoose.mongoose.HydratedDocument<TestClass, IObjectWithTypegooseFunction & DefaultIdVirtual, BeAnObject, DefaultIdVirtual>
  >();

  const someFoundDoc = await TestClassModel.findOne();

  expect(someFoundDoc).type.toBe<typegoose.mongoose.HydratedDocument<
    TestClass,
    IObjectWithTypegooseFunction & DefaultIdVirtual,
    BeAnObject,
    DefaultIdVirtual
  > | null>();

  expect(someNewDoc._id).type.toBe<typegoose.mongoose.Types.ObjectId>();
}

testDocumentType();

async function gh732() {
  type DefaultIdVirtual = typegoose.mongoose.DefaultIdVirtual;

  class SomeClass {
    @typegoose.prop()
    public someoptionalProp?: string;

    @typegoose.prop({ required: true })
    public somerequiredProp!: string;
  }

  const SomeClassModel = typegoose.getModelForClass(SomeClass);

  const doc = await SomeClassModel.create({ someoptionalProp: 'helloopt', somerequiredProp: 'helloreq' });

  expect(doc).type.toBe<
    typegoose.mongoose.HydratedDocument<SomeClass, IObjectWithTypegooseFunction & DefaultIdVirtual, BeAnObject, DefaultIdVirtual>
  >();

  const toobj = doc.toObject();
  const tojson = doc.toJSON();

  expect(toobj).type.toBe<
    SomeClass & { _id: typegoose.mongoose.Types.ObjectId } & Required<{
        _id: typegoose.mongoose.Types.ObjectId;
      }> & { __v: number }
  >();
  expect(tojson).type.toBe<typegoose.mongoose.Default__v<SomeClass & { _id: typegoose.mongoose.Types.ObjectId }>>();
}

gh732();

function postHookErrorOption() {
  @typegoose.post<TestErrorOption>(
    'countDocuments',
    function (...args) {
      expect(args[0]).type.toBe<NativeError>();
      expect(args[1]).type.toBe<any>();
      expect(args[2]).type.toBe<typegoose.mongoose.CallbackWithoutResultAndOptionalError>();
    },
    { errorHandler: true }
  )
  @typegoose.post<TestErrorOption>(
    'deleteOne',
    function (...args) {
      expect(args[0]).type.toBe<NativeError>();
      expect(args[1]).type.toBe<any>();
      expect(args[2]).type.toBe<typegoose.mongoose.CallbackWithoutResultAndOptionalError>();
    },
    { errorHandler: true }
  )
  @typegoose.post(
    'aggregate',
    function (...args) {
      expect(args[0]).type.toBe<NativeError>();
      expect(args[1]).type.toBe<any[]>();
      expect(args[2]).type.toBe<typegoose.mongoose.CallbackWithoutResultAndOptionalError>();
    },
    { errorHandler: true }
  )
  @typegoose.post<typeof TestErrorOption>(
    'insertMany',
    function (...args) {
      expect(args[0]).type.toBe<NativeError>();
      expect(args[1]).type.toBe<any>();
      expect(args[2]).type.toBe<typegoose.mongoose.CallbackWithoutResultAndOptionalError>();
    },
    { errorHandler: true }
  )
  class TestErrorOption {}
}

postHookErrorOption();

function preHookExplicitDocumentQuery() {
  @typegoose.pre<TestExplicitOption>(
    'save',
    function () {
      expect(this).type.toBe<typegoose.mongoose.HydratedDocument<typegoose.DocumentType<TestExplicitOption>>>();
    },
    { document: true }
  )
  @typegoose.pre(
    'updateOne',
    function () {
      expect(this.isNew).type.toBe<boolean>();
    },
    { document: true, query: false }
  )
  @typegoose.pre(
    'updateOne',
    function () {
      this.find();
    },
    { document: false, query: true }
  )
  class TestExplicitOption {}
}

preHookExplicitDocumentQuery();

function discriminatorWithDifferentId() {
  class Base {
    @prop({ type: () => String, required: true })
    _id!: string;
  }

  class Child extends Base {
    someProb!: string;
  }

  const BaseModel = typegoose.getModelForClass(Base);

  const ChildModel = typegoose.getDiscriminatorModelForClass(BaseModel, Child);
}

discriminatorWithDifferentId();

function testFilterFunctionsType() {
  class Nested {
    @prop()
    public test?: string;
  }

  class Root {
    @prop()
    public primitive?: string;

    @prop({ type: String })
    public primitiveArr?: string[];

    public test(v: string) {
      console.log('hello', v);
    }

    get testy() {
      return 'hello';
    }

    set testy(v) {
      return;
    }

    public static stest(v: string) {
      console.log('stest', v);
    }

    @prop()
    public nest?: Nested;

    @prop()
    public ref?: typegoose.Ref<Nested>;

    @prop({ type: () => Nested })
    public nestArr?: Nested[];

    @prop({ ref: () => Nested })
    public refArr?: typegoose.Ref<Nested>[];
  }

  expect<Pick<Root, keyof Root>>().type.toBe<{
    ref?: typegoose.types.Ref<Nested, typegoose.mongoose.Types.ObjectId> | undefined;
    test: (v: string) => void;
    primitive?: string | undefined;
    primitiveArr?: string[] | undefined;
    nest?: Nested | undefined;
    nestArr?: Nested[] | undefined;
    refArr?: typegoose.types.Ref<Nested>[] | undefined;
    testy: string;
  }>();

  expect<typegoose.types.FilterOutFunctionKeys<Root>>().type.toBe<{
    ref?: typegoose.types.Ref<Nested, typegoose.mongoose.Types.ObjectId> | undefined;
    // test: (v: string) => void;
    primitive?: string | undefined;
    primitiveArr?: string[] | undefined;
    nest?: Nested | undefined;
    nestArr?: Nested[] | undefined;
    refArr?: typegoose.types.Ref<Nested>[] | undefined;
    testy: string;
  }>();
}

testFilterFunctionsType();

async function queryhelpers() {
  interface FindHelpers {
    findByName: typegoose.types.AsQueryMethod<typeof findByName>;
    findByLastname: typegoose.types.AsQueryMethod<typeof findByLastname>;
  }

  function findByName(this: typegoose.types.QueryHelperThis<typeof QueryMethodsClass, FindHelpers>, name: string) {
    expect(this).type.toBe<
      typegoose.mongoose.QueryWithHelpers<
        typegoose.DocumentType<QueryMethodsClass, FindHelpers> | null,
        typegoose.DocumentType<QueryMethodsClass, FindHelpers>,
        FindHelpers,
        QueryMethodsClass
      >
    >();

    return this.find({ name });
  }

  function findByLastname(this: typegoose.types.QueryHelperThis<typeof QueryMethodsClass, FindHelpers>, lastname: string) {
    expect(this).type.toBe<
      typegoose.mongoose.QueryWithHelpers<
        typegoose.DocumentType<QueryMethodsClass, FindHelpers> | null,
        typegoose.DocumentType<QueryMethodsClass, FindHelpers>,
        FindHelpers,
        QueryMethodsClass
      >
    >();

    return this.find({ lastname });
  }

  @typegoose.queryMethod(findByName)
  @typegoose.queryMethod(findByLastname)
  class QueryMethodsClass {
    @prop({ required: true })
    public name: string;

    @prop({ required: true })
    public lastname: string;
  }

  const QueryMethodsModel = typegoose.getModelForClass<typeof QueryMethodsClass, FindHelpers>(QueryMethodsClass);

  const doc = await QueryMethodsModel.create({ name: 'hello', lastname: 'world' });

  expect(doc.name).type.toBe<string>();
  expect(doc.lastname).type.toBe<string>();

  const found = await QueryMethodsModel.find().findByName('hello').findByLastname('world').orFail().exec();

  expect(found[0].name).type.toBe<string>();
  expect(found[0].lastname).type.toBe<string>();

  expect(found).type.toBe<typegoose.types.DocumentType<QueryMethodsClass, FindHelpers>[]>();

  const found2 = await QueryMethodsModel.find().findByName('hello');

  expect(found2).type.toBe<typegoose.types.DocumentType<QueryMethodsClass, FindHelpers>[]>();
}

queryhelpers();

async function queryhelpersInheritance() {
  interface FindHelpersBase<
    U extends typegoose.types.AnyParamConstructor<QueryMethodsClassBase> = typeof QueryMethodsClassBase,
    QH = FindHelpersBase<any, any>,
  > {
    findByName: typegoose.types.AsQueryMethod<typeof findByName<U, QH>>;
    findByLastname: typegoose.types.AsQueryMethod<typeof findByLastname<U, QH>>;
    findOneByName: typegoose.types.AsQueryMethod<typeof findOneByName<U, QH>>;
  }

  function findByName<U extends typegoose.types.AnyParamConstructor<QueryMethodsClassBase>, QH>(
    this: typegoose.types.QueryHelperThis<U, QH>,
    name: string
  ) {
    return this.find({ name });
  }

  function findByLastname<U extends typegoose.types.AnyParamConstructor<QueryMethodsClassBase>, QH>(
    this: typegoose.types.QueryHelperThis<U, QH>,
    lastname: string
  ) {
    return this.find({ lastname });
  }

  function findOneByName<U extends typegoose.types.AnyParamConstructor<QueryMethodsClassBase>, QH>(
    this: typegoose.types.QueryHelperThis<U, QH>,
    name: string
  ) {
    return this.findOne({ name });
  }

  @typegoose.queryMethod(findByName)
  @typegoose.queryMethod(findByLastname)
  @typegoose.queryMethod(findOneByName)
  class QueryMethodsClassBase {
    @prop({ required: true })
    public name: string;

    @prop({ required: true })
    public lastname: string;
  }

  interface FindHelpersExtended<
    U extends typegoose.types.AnyParamConstructor<QueryMethodsClassExtended> = typeof QueryMethodsClassExtended,
    QH = FindHelpersExtended<any, any>,
  > extends FindHelpersBase<U, QH> {
    findByAge: typegoose.types.AsQueryMethod<typeof findByAge<U, QH>>;
  }

  function findByAge<U extends typegoose.types.AnyParamConstructor<QueryMethodsClassExtended>, QH>(
    this: typegoose.types.QueryHelperThis<U, QH>,
    age: number
  ) {
    return this.find({ age });
  }

  @typegoose.queryMethod(findByAge)
  class QueryMethodsClassExtended extends QueryMethodsClassBase {
    @prop({ required: true })
    public age: number;
  }

  class DerivedNoHelpers extends QueryMethodsClassBase {
    @prop({ required: true })
    public extra: number;
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ExtendedHelpers extends FindHelpersExtended<typeof QueryMethodsClassExtended, ExtendedHelpers> {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface DerivedHelpers extends FindHelpersBase<typeof DerivedNoHelpers, DerivedHelpers> {}

  const QueryMethodsExtendedModel = typegoose.getModelForClass<typeof QueryMethodsClassExtended, ExtendedHelpers>(
    QueryMethodsClassExtended
  );
  const DerivedNoHelpersModel = typegoose.getModelForClass<typeof DerivedNoHelpers, DerivedHelpers>(DerivedNoHelpers);

  // Case 1: assigning helpers to the interface
  const assignedHelpers: FindHelpersBase = { findByName, findByLastname, findOneByName };
  expect(assignedHelpers).type.toBe<FindHelpersBase>();

  // Case 2: inheritance chaining
  const found = await QueryMethodsExtendedModel.find().findByName('hello').findByLastname('world').findByAge(10).orFail().exec();

  expect(found[0].name).type.toBe<string>();
  expect(found[0].lastname).type.toBe<string>();
  expect(found[0].age).type.toBe<number>();
  expect(found).type.toBe<typegoose.types.DocumentType<QueryMethodsClassExtended, ExtendedHelpers>[]>();

  // Case 3: derived class with new @prop, no new helpers
  const derivedFound = await DerivedNoHelpersModel.find().findByName('hello').exec();

  expect(derivedFound[0].name).type.toBe<string>();
  expect(derivedFound[0].extra).type.toBe<number>();
  expect(derivedFound).type.toBe<typegoose.types.DocumentType<DerivedNoHelpers, DerivedHelpers>[]>();

  // Case 4: findOne preserves null
  const foundOne = await QueryMethodsExtendedModel.findOne().findOneByName('hello').exec();

  expect(foundOne).type.toBe<typegoose.types.DocumentType<QueryMethodsClassExtended, ExtendedHelpers> | null>();
}

queryhelpersInheritance();

function initHook814() {
  @typegoose.pre('init', (doc) => {
    expect(this).type.toBe</* typegoose.DocumentType<any> */ any>();
    expect(doc).type.toBe<unknown>();
  })
  @typegoose.post('init', (doc) => {
    expect(this).type.toBe<any>();
    expect(doc).type.toBe<typegoose.mongoose.HydratedDocument<typegoose.DocumentType<unknown>>>();
  })
  class BasicNoOptions {
    @typegoose.prop()
    public something?: string;
  }

  @typegoose.pre<typegoose.DocumentType<OverwriteFirstGeneric>>('init', function hook(doc) {
    expect(this).type.toBe<typegoose.DocumentType<OverwriteFirstGeneric>>();
    expect(doc).type.toBe<unknown>();
  })
  @typegoose.post<typegoose.DocumentType<OverwriteFirstGeneric>>('init', function hook(doc) {
    expect(this).type.toBe<typegoose.DocumentType<OverwriteFirstGeneric>>();
    expect(doc).type.toBe<typegoose.DocumentType<OverwriteFirstGeneric>>();
  })
  class OverwriteFirstGeneric {
    @typegoose.prop()
    public something?: string;
  }

  @typegoose.pre<typegoose.DocumentType<OverwriteBothGenerics>, OverwriteBothGenerics>('init', function hook(doc) {
    expect(this).type.toBe<typegoose.DocumentType<OverwriteBothGenerics>>();
    expect(doc).type.toBe<OverwriteBothGenerics>();
  })
  @typegoose.post<unknown, typegoose.DocumentType<OverwriteFirstGeneric>>('init', function hook(doc) {
    expect(this).type.toBe<typegoose.DocumentType<OverwriteFirstGeneric>>();
    expect(doc).type.toBe<typegoose.DocumentType<OverwriteFirstGeneric>>();
  })
  class OverwriteBothGenerics {
    @typegoose.prop()
    public something?: string;
  }
}

initHook814();

function modelOptionsGenerics() {
  @typegoose.modelOptions<typeof Test>({
    schemaOptions: {
      toObject: {
        transform(doc, ret, options) {
          expect(doc).type.toBe<typegoose.DocumentType<Test>>();
          expect(ret).type.toBeAssignableTo<Test>();
        },
      },
    },
  })
  class Test {
    @prop()
    public prop1?: string;

    @prop({ required: true })
    public test1!: number;
  }
}

modelOptionsGenerics();

async function documentArrayType() {
  class Child {
    @prop()
    public prop1?: string;

    @prop({ required: true })
    public prop2!: number;
  }

  class Parent {
    @prop()
    public someOtherProp?: string;

    @prop({ required: true, type: () => [Child] })
    public array1!: typegoose.DocumentArrayType<Child>;

    @prop({ type: () => [Child] })
    public array2?: typegoose.DocumentArrayType<Child>;
  }

  const Model = typegoose.getModelForClass(Parent);

  const doc = await Model.create({
    someOtherProp: 'hello0',
    array1: [{ prop1: 'hello1', prop2: 1 }],
    array2: [{ prop1: 'hello2', prop2: 2 }],
  });

  expect(doc.someOtherProp).type.toBe<string | undefined>();
  expect(doc.array1).type.toBe<typegoose.mongoose.Types.DocumentArray<Child, typegoose.ArraySubDocumentType<Child>>>();
  expect(doc.array1.id('nonexistend')).type.toBe<typegoose.ArraySubDocumentType<Child> | null>();
  expect(doc.array1[0]).type.toBe<typegoose.ArraySubDocumentType<Child>>();
  expect(doc.array1[0].parentArray()).type.toBe<typegoose.mongoose.Types.DocumentArray<unknown>>();
  expect(doc.array1[0].ownerDocument()).type.toBe<typegoose.mongoose.Document>();

  expect(doc.array2).type.toBe<typegoose.mongoose.Types.DocumentArray<Child, typegoose.ArraySubDocumentType<Child>> | undefined>();
  expect(doc.array2!.id('nonexistend')).type.toBe<typegoose.ArraySubDocumentType<Child> | null>();
  expect(doc.array2![0]).type.toBe<typegoose.ArraySubDocumentType<Child>>();
  expect(doc.array2![0].parentArray()).type.toBe<typegoose.mongoose.Types.DocumentArray<unknown>>();
  expect(doc.array2![0].ownerDocument()).type.toBe<typegoose.mongoose.Document>();
}

documentArrayType();

async function supportsBulkSaveWithOverwrite() {
  class Foo {
    @prop()
    public name?: string;
  }

  const FooModel = typegoose.getModelForClass(Foo);

  const foo: typegoose.DocumentType<Foo> = new FooModel({
    name: 'test',
  });

  // changed with mongoose 9.2.3 to take "THydratedDocumentType" instead of plain "Array"
  await FooModel.bulkSave([foo]);
}

supportsBulkSaveWithOverwrite();

async function supportsBulkSaveWithoutOverwrite() {
  class Foo {
    @prop()
    public name?: string;
  }

  const FooModel = typegoose.getModelForClass(Foo);

  const foo = new FooModel({
    name: 'test',
  });

  await FooModel.bulkSave([foo]);
}

supportsBulkSaveWithoutOverwrite();

function strictPluginOptions() {
  interface PluginOptions {
    test1?: boolean;
  }

  function somePlugin(schema: typegoose.mongoose.Schema, options: PluginOptions) {
    schema.virtual('testy', () => undefined);
  }

  typegoose.plugin(somePlugin, {});
  typegoose.plugin(somePlugin, { test1: true });

  // @ts-expect-error Object literal may only specify known properties, and 'unknownOption' does not exist in type 'PluginOptions'
  typegoose.plugin(somePlugin, { unknownOption: true });
}

strictPluginOptions();

function pluginsWithUnknownOptions() {
  function somePlugin1(schema: typegoose.mongoose.Schema, options: unknown) {
    schema.virtual('testy', () => undefined);
  }

  typegoose.plugin(somePlugin1, {});
  typegoose.plugin(somePlugin1, { test1: true });
  typegoose.plugin(somePlugin1, { unknownOption: true });

  function somePlugin2(schema: typegoose.mongoose.Schema, options: any) {
    schema.virtual('testy', () => undefined);
  }

  typegoose.plugin(somePlugin2, {});
  typegoose.plugin(somePlugin2, { test1: true });
  typegoose.plugin(somePlugin2, { unknownOption: true });
}

pluginsWithUnknownOptions();

function pluginWithoutOptions() {
  function somePlugin(schema: typegoose.mongoose.Schema) {
    schema.virtual('testy', () => undefined);
  }

  // @ts-expect-error Argument of type '{}' is not assignable to parameter of type 'undefined'
  typegoose.plugin(somePlugin, {});
  // @ts-expect-error Argument of type '{ test1: boolean; }' is not assignable to parameter of type 'undefined'
  typegoose.plugin(somePlugin, { test1: true });
  // @ts-expect-error Argument of type '{ unknownOption: boolean; }' is not assignable to parameter of type 'undefined'
  typegoose.plugin(somePlugin, { unknownOption: true });
}

pluginWithoutOptions();

async function allowCustomIdField() {
  @typegoose.modelOptions({ schemaOptions: { id: false } })
  class WithId {
    @prop({ required: true })
    public id!: number;

    @prop()
    public other?: string;
  }

  const Model = typegoose.getModelForClass(WithId);

  const doc = await Model.create({ id: 0, other: 'hello' });

  expect(doc.id).type.toBe<number>();
}

allowCustomIdField();
