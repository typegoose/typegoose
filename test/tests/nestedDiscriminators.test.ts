import { constructors, models } from '../../src/internal/data';
import { getModelForClass, getName, modelOptions, mongoose, prop } from '../../src/typegoose';

beforeEach(() => {
  // Clear all models and caches, because in this test the names are re-used
  mongoose.deleteModel(/.*/);
  constructors.clear();
  models.clear();
});

it('should make use of nested-discriminators [typegoose/typegoose#25]', async () => {
  enum BuildingTypes {
    Garage = 'GarageNormal',
    SummerHouse = 'SummerHouseNormal',
  }

  @modelOptions({
    schemaOptions: {
      discriminatorKey: 'type',
      // set to "throw" that if the discriminators don't get applied it fails instead of silently discarding non-existent values
      strict: 'throw',
      _id: false,
    },
  })
  class BuildingNormal {
    @prop({ required: true })
    public width!: number;

    @prop({ enum: BuildingTypes, required: true })
    public type!: BuildingTypes;
  }

  class GarageNormal extends BuildingNormal {
    @prop({ required: true })
    public slotsForCars!: number;
  }

  class SummerHouseNormal extends BuildingNormal {
    @prop({ required: true })
    public distanceToLake!: number;
  }

  class AreaNormal {
    @prop({ type: BuildingNormal, discriminators: () => [GarageNormal, SummerHouseNormal], required: true })
    public buildings!: BuildingNormal[];
  }

  const AreaModel = getModelForClass(AreaNormal);

  {
    const area = await AreaModel.create({
      buildings: [
        { type: BuildingTypes.SummerHouse, distanceToLake: 100, width: 80 } as SummerHouseNormal,
        { type: BuildingTypes.Garage, slotsForCars: 20, width: 50 } as GarageNormal,
      ],
    });

    const docPOJO = area.toJSON();
    expect(docPOJO).toHaveProperty('buildings');
    expect(docPOJO.buildings).toEqual([
      {
        width: 80,
        type: getName(SummerHouseNormal),
        distanceToLake: 100,
      },
      {
        width: 50,
        type: getName(GarageNormal),
        slotsForCars: 20,
      },
    ]);

    const schemaPath: any = AreaModel.schema.path('buildings');
    expect(schemaPath).toBeInstanceOf(mongoose.Schema.Types.DocumentArray);
    expect(schemaPath.schemaOptions.type).toHaveProperty('discriminators');
  }
});

it('should make use of nested-discriminators (options as object) [typegoose/typegoose#25]', async () => {
  enum BuildingTypes {
    Garage = 'G',
    SummerHouse = 'S',
  }

  @modelOptions({
    schemaOptions: {
      discriminatorKey: 'type',
      // set to "throw" that if the discriminators don't get applied it fails instead of silently discarding non-existent values
      // strict: 'throw',
      _id: false,
    },
  })
  class BuildingObject {
    @prop({ default: 100 })
    public width: number;

    @prop({ required: true, enum: BuildingTypes })
    public type: BuildingTypes;
  }

  class GarageObject extends BuildingObject {
    @prop({ default: 10 })
    public slotsForCars: number;
  }

  class SummerHouseObject extends BuildingObject {
    @prop({ default: 100 })
    public distanceToLake: number;
  }

  class AreaObject {
    @prop({
      type: BuildingObject,
      discriminators: () => [
        { type: GarageObject, value: BuildingTypes.Garage },
        { type: SummerHouseObject, value: BuildingTypes.SummerHouse },
      ],
    })
    public buildings: BuildingObject[];
  }

  const AreaModel = getModelForClass(AreaObject);

  {
    const area = await AreaModel.create({
      buildings: [
        { type: BuildingTypes.SummerHouse, distanceToLake: 100 } as SummerHouseObject,
        { type: BuildingTypes.Garage, slotsForCars: 20 } as GarageObject,
      ],
    });

    const docPOJO = area.toJSON();
    expect(docPOJO).toHaveProperty('buildings');
    expect(docPOJO.buildings).toEqual([
      {
        width: 100,
        type: BuildingTypes.SummerHouse,
        distanceToLake: 100,
      },
      {
        width: 100,
        type: BuildingTypes.Garage,
        slotsForCars: 20,
      },
    ]);

    const schemaPath: any = AreaModel.schema.path('buildings');
    expect(schemaPath).toBeInstanceOf(mongoose.Schema.Types.DocumentArray);
    expect(schemaPath.schemaOptions.type).toHaveProperty('discriminators');
  }
});

it('should work on multi-dimensional arrays', async () => {
  enum BuildingTypes {
    Garage = 'G',
    SummerHouse = 'S',
  }

  @modelOptions({
    schemaOptions: {
      discriminatorKey: 'type',
      // set to "throw" that if the discriminators don't get applied it fails instead of silently discarding non-existent values
      // strict: 'throw',
      _id: false,
    },
  })
  class BuildingObject {
    @prop({ default: 100 })
    public width: number;

    @prop({ required: true, enum: BuildingTypes })
    public type: BuildingTypes;
  }

  class GarageObject extends BuildingObject {
    @prop({ default: 10 })
    public slotsForCars: number;
  }

  class SummerHouseObject extends BuildingObject {
    @prop({ default: 100 })
    public distanceToLake: number;
  }

  class AreaObject {
    @prop({
      type: [[BuildingObject]],
      discriminators: () => [
        { type: GarageObject, value: BuildingTypes.Garage },
        { type: SummerHouseObject, value: BuildingTypes.SummerHouse },
      ],
    })
    public buildings: BuildingObject[][];
  }

  const AreaModel = getModelForClass(AreaObject);

  {
    const schema = AreaModel.schema;
    type ArrayPathLevel1 = mongoose.Schema.Types.Array & { casterConstructor: { caster: mongoose.Schema.Types.String } };
    const schemaPathLevel1: ArrayPathLevel1 = schema.path('buildings') as any;
    // console.log('level 1', schemaPathLevel1);
    expect(schemaPathLevel1).toBeInstanceOf(mongoose.Schema.Types.Array);
    type ArrayPathLevel2 = mongoose.Schema.Types.DocumentArray & {
      casterConstructor: { caster: mongoose.Schema.Types.String };
      schemaOptions: any;
    };
    const schemaPathLevel2: ArrayPathLevel2 = schema.path('buildings.$') as any;
    // console.log('level 2', schemaPathLevel2.schemaOptions.type.discriminators);
    expect(schemaPathLevel2).toBeInstanceOf(mongoose.Schema.Types.DocumentArray);
    expect(schemaPathLevel2.schemaOptions.type).toHaveProperty('discriminators');
  }

  {
    const area = await AreaModel.create({
      buildings: [
        [
          { type: BuildingTypes.SummerHouse, distanceToLake: 100 } as SummerHouseObject,
          { type: BuildingTypes.Garage, slotsForCars: 20 } as GarageObject,
        ],
      ],
    });

    const docPOJO = area.toJSON();
    expect(docPOJO).toHaveProperty('buildings');
    expect(docPOJO.buildings[0]).toEqual([
      {
        width: 100,
        type: BuildingTypes.SummerHouse,
        distanceToLake: 100,
      },
      {
        width: 100,
        type: BuildingTypes.Garage,
        slotsForCars: 20,
      },
    ]);
  }
});

describe('"customName" in "DiscriminatorObject" [typegoose/typegoose#1051]', () => {
  @modelOptions({ schemaOptions: { discriminatorKey: 'type', _id: false } })
  class MFABase {
    @prop({ required: true })
    public type!: string;
  }

  class MFASimple extends MFABase {
    @prop({ required: true })
    public target!: string;
  }

  /** Get the names of all discriminators registered on "path" */
  function getDiscriminatorNames(model: mongoose.Model<any>, path: string): string[] {
    return Object.keys((model.schema.path(path) as any).Constructor.discriminators);
  }

  it('should allow using the same class multiple times', async () => {
    class UserSameClass {
      @prop({
        type: () => [MFABase],
        discriminators: () => [
          { type: MFASimple, value: 'email' },
          { type: MFASimple, value: 'sms', customName: 'MFASms' },
        ],
      })
      public mfa!: MFABase[];
    }

    const UserModel = getModelForClass(UserSameClass);

    expect(getDiscriminatorNames(UserModel, 'mfa')).toStrictEqual(['MFASimple', 'MFASms']);

    const { _id } = await UserModel.create({
      mfa: [{ type: 'email', target: 'user@example.com' } as MFASimple, { type: 'sms', target: '12345' } as MFASimple],
    });
    const found = await UserModel.findById(_id).orFail().exec();

    expect(found.toObject().mfa).toStrictEqual([
      { type: 'email', target: 'user@example.com' },
      { type: 'sms', target: '12345' },
    ]);

    // the properties of the class have to be validated for both names
    await expect(new UserModel({ mfa: [{ type: 'email' }, { type: 'sms' }] }).validate()).rejects.toMatchObject({
      errors: { 'mfa.0.target': { kind: 'required' }, 'mfa.1.target': { kind: 'required' } },
    });
  });

  it('should still error if the same class is used multiple times without "customName"', () => {
    class UserDuplicateName {
      @prop({
        type: () => [MFABase],
        discriminators: () => [
          { type: MFASimple, value: 'email' },
          { type: MFASimple, value: 'sms' },
        ],
      })
      public mfa!: MFABase[];
    }

    expect(() => getModelForClass(UserDuplicateName)).toThrow('Discriminator with name "MFASimple" already exists');
  });

  it('should use "customName" as the default for "value"', () => {
    class UserNoValue {
      @prop({ type: () => [MFABase], discriminators: () => [{ type: MFASimple, customName: 'MFASms' }] })
      public mfa!: MFABase[];
    }

    const doc = new (getModelForClass(UserNoValue))({ mfa: [{ type: 'MFASms', target: '12345' } as MFASimple] });

    expect(doc.toObject().mfa).toStrictEqual([{ type: 'MFASms', target: '12345' }]);
  });

  it('should overwrite the class options and support functions and "automaticName"', () => {
    @modelOptions({ options: { customName: 'NamedByClass' } })
    class MFANamed extends MFABase {}

    @modelOptions({ options: { automaticName: true } })
    class MFAAutomatic extends MFABase {}

    class UserNaming {
      @prop({
        type: () => [MFABase],
        discriminators: () => [
          { type: MFANamed, value: '1' },
          { type: MFANamed, value: '2', customName: 'Overwritten' },
          { type: MFANamed, value: '3', customName: (options) => `${options.options?.customName}Function` },
          { type: MFAAutomatic, value: '4', customName: 'Suffix' },
        ],
      })
      public mfa!: MFABase[];
    }

    expect(getDiscriminatorNames(getModelForClass(UserNaming), 'mfa')).toStrictEqual([
      'NamedByClass',
      'Overwritten',
      'NamedByClassFunction',
      'MFAAutomatic_Suffix',
    ]);
  });
});

describe('as model-option on base', () => {
  it('should make use of nested-discriminators [typegoose/typegoose#25]', async () => {
    enum BuildingTypes {
      Garage = 'GarageNormal',
      SummerHouse = 'SummerHouseNormal',
    }

    @modelOptions({
      schemaOptions: {
        discriminatorKey: 'type',
        // set to "throw" that if the discriminators don't get applied it fails instead of silently discarding non-existent values
        strict: 'throw',
        _id: false,
      },
      options: {
        discriminators: () => [GarageNormal, SummerHouseNormal],
      },
    })
    class BuildingNormal {
      @prop({ required: true })
      public width!: number;

      @prop({ enum: BuildingTypes, required: true })
      public type!: BuildingTypes;
    }

    class GarageNormal extends BuildingNormal {
      @prop({ required: true })
      public slotsForCars!: number;
    }

    class SummerHouseNormal extends BuildingNormal {
      @prop({ required: true })
      public distanceToLake!: number;
    }

    class AreaNormal {
      @prop({ type: BuildingNormal, required: true })
      public buildings!: BuildingNormal[];
    }

    const AreaModel = getModelForClass(AreaNormal);

    {
      const area = await AreaModel.create({
        buildings: [
          { type: BuildingTypes.SummerHouse, distanceToLake: 100, width: 80 } as SummerHouseNormal,
          { type: BuildingTypes.Garage, slotsForCars: 20, width: 50 } as GarageNormal,
        ],
      });

      const docPOJO = area.toJSON();
      expect(docPOJO).toHaveProperty('buildings');
      expect(docPOJO.buildings).toEqual([
        {
          width: 80,
          type: getName(SummerHouseNormal),
          distanceToLake: 100,
        },
        {
          width: 50,
          type: getName(GarageNormal),
          slotsForCars: 20,
        },
      ]);

      const schemaPath: any = AreaModel.schema.path('buildings');
      expect(schemaPath).toBeInstanceOf(mongoose.Schema.Types.DocumentArray);
      expect(schemaPath.schemaOptions.type).toHaveProperty('discriminators');
    }
  });

  it('should make use of nested-discriminators (options as object) [typegoose/typegoose#25]', async () => {
    enum BuildingTypes {
      Garage = 'G',
      SummerHouse = 'S',
    }

    @modelOptions({
      schemaOptions: {
        discriminatorKey: 'type',
        // set to "throw" that if the discriminators don't get applied it fails instead of silently discarding non-existent values
        // strict: 'throw',
        _id: false,
      },
      options: {
        discriminators: () => [
          { type: GarageObject, value: BuildingTypes.Garage },
          { type: SummerHouseObject, value: BuildingTypes.SummerHouse },
        ],
      },
    })
    class BuildingObject {
      @prop({ default: 100 })
      public width: number;

      @prop({ required: true, enum: BuildingTypes })
      public type: BuildingTypes;
    }

    class GarageObject extends BuildingObject {
      @prop({ default: 10 })
      public slotsForCars: number;
    }

    class SummerHouseObject extends BuildingObject {
      @prop({ default: 100 })
      public distanceToLake: number;
    }

    class AreaObject {
      @prop({
        type: BuildingObject,
      })
      public buildings: BuildingObject[];
    }

    const AreaModel = getModelForClass(AreaObject);

    {
      const area = await AreaModel.create({
        buildings: [
          { type: BuildingTypes.SummerHouse, distanceToLake: 100 } as SummerHouseObject,
          { type: BuildingTypes.Garage, slotsForCars: 20 } as GarageObject,
        ],
      });

      const docPOJO = area.toJSON();
      expect(docPOJO).toHaveProperty('buildings');
      expect(docPOJO.buildings).toEqual([
        {
          width: 100,
          type: BuildingTypes.SummerHouse,
          distanceToLake: 100,
        },
        {
          width: 100,
          type: BuildingTypes.Garage,
          slotsForCars: 20,
        },
      ]);

      const schemaPath: any = AreaModel.schema.path('buildings');
      expect(schemaPath).toBeInstanceOf(mongoose.Schema.Types.DocumentArray);
      expect(schemaPath.schemaOptions.type).toHaveProperty('discriminators');
    }
  });
});
