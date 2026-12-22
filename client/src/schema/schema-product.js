/**
 * Schema.org Product hierarchy — product types and subtypes.
 * Entities: 10 (Product, IndividualProduct, ProductGroup, ProductModel, Vehicle, Car, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~3,437
 */
export const SCHEMA_PRODUCT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Product",
  "title": {
    "en": "Product",
    "pt": "Produto",
    "es": "Producto",
    "it": "Prodotto",
    "de": "Produkt",
    "fr": "Produit"
  },
  "description": {
    "pt": "Qualquer produto ou serviço oferecido, físico ou digital, incluindo bens de consumo, serviços ou veículos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Thing",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "DietarySupplement",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Drug",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "IndividualProduct",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ProductCollection",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ProductGroup",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ProductModel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SomeProducts",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Vehicle",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "brand": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "brand",
      "title": {
        "en": "Brand",
        "pt": "Marca",
        "es": "Marca",
        "it": "Marchio",
        "de": "Marke",
        "fr": "Marque"
      },
      "description": {
        "en": "The brand(s) associated with a product or service, or the brand(s) maintained by an organization or business person.",
        "pt": "As marcas associadas a um produto ou serviço, ou as marcas mantidas por uma organização ou pessoa de negócios.",
        "es": "Las marcas asociadas con un producto o servicio, o las marcas mantenidas por una organización o persona de negocios.",
        "it": "I marchi associati a un prodotto o servizio, o i marchi mantenuti da un'organizzazione o da un uomo d'affari.",
        "de": "Die Marken, die mit einem Produkt oder einer Dienstleistung verbunden sind, oder die Marken, die von einer Organisation oder einer Geschäftsperson gepflegt werden.",
        "fr": "La ou les marques associées à un produit ou service, ou la ou les marques maintenues par une organisation ou une personne morale."
      },
      "pointer": {
        "target_entity": [
          "Brand",
          "Organization"
        ]
      }
    },
    "logo": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "logo",
      "title": {
        "en": "Logo",
        "pt": "Logo",
        "es": "Logo",
        "it": "Logo",
        "de": "Logo",
        "fr": "Logo"
      },
      "description": {
        "en": "An associated logo.",
        "pt": "Um logo associado.",
        "es": "Un logo asociado.",
        "it": "Un logo associato.",
        "de": "Ein zugehöriges Logo.",
        "fr": "Un logo associé."
      },
      "pointer": {
        "target_entity": "ImageObject"
      }
    },
    "slogan": {
      "attribute_kind": [
        "text"
      ],
      "name": "slogan",
      "title": {
        "en": "Slogan",
        "pt": "Slogan",
        "es": "Eslogan",
        "it": "Slogan",
        "de": "Slogan",
        "fr": "Slogan"
      },
      "description": {
        "en": "A slogan or motto associated with the item.",
        "pt": "Um slogan ou lema associado ao item.",
        "es": "Un lema o divisa asociado al artículo.",
        "it": "Uno slogan o motto associato all'elemento.",
        "de": "Ein Slogan oder Motto, das mit dem Artikel verbunden ist.",
        "fr": "Un slogan ou une devise associée à l'élément."
      }
    },
    "gtin": {
      "attribute_kind": [
        "text",
        "url"
      ],
      "name": "gtin",
      "title": {
        "en": "Gtin",
        "pt": "GTIN",
        "es": "GTIN",
        "it": "GTIN",
        "de": "GTIN",
        "fr": "GTIN"
      },
      "description": {
        "en": "A Global Trade Item Number (GTIN). GTINs identify trade items, including products and services, using numeric identification codes. A correct gtin value should be a valid GTIN, which means that it should be an all-numeric string of either 8, 12, 13 or 14 digits, or a \"GS1 Digital Link\" URL based on such a string. The numeric component should also have a valid GS1 check digit and meet the other rules for valid GTINs. Left-padding of the gtin values is not required or encouraged. The gtin property generalizes the earlier gtin8, gtin12, gtin13, and gtin14 properties. The GS1 digital link specifications expresses GTINs as URLs (URIs, IRIs, etc.). Digital Links should be populated into the hasGS1DigitalLink attribute. Note also that this is a definition for how to include GTINs in Schema.org data, and not a definition of GTINs in general - see the GS1 documentation for authoritative details.",
        "pt": "Um Global Trade Item Number (GTIN). GTINs identificam itens de comércio, incluindo produtos e serviços, usando códigos de identificação numéricos. Um valor GTIN correto deve ser um GTIN válido, o que significa que deve ser uma string totalmente numérica de 8, 12, 13 ou 14 dígitos, ou uma URL \"GS1 Digital Link\" baseada em tal string. O componente numérico também deve ter um dígito de verificação GS1 válido e atender às outras regras para GTINs válidos. O preenchimento à esquerda dos valores GTIN não é necessário nem encorajado. A propriedade GTIN generaliza as propriedades anteriores gtin8, gtin12, gtin13 e gtin14. As especificações do link digital GS1 expressam GTINs como URLs (URIs, IRIs, etc.). Links Digitais devem ser preenchidos no atributo hasGS1DigitalLink. Observe também que esta é uma definição de como incluir GTINs em dados do Schema.org, e não uma definição de GTINs em geral - consulte a documentação GS1 para obter detalhes autorizados.",
        "es": "Un Global Trade Item Number (GTIN). Los GTINs identifican artículos comerciales, incluyendo productos y servicios, usando códigos de identificación numéricos. Un valor GTIN correcto debe ser un GTIN válido, lo que significa que debe ser una cadena completamente numérica de 8, 12, 13 o 14 dígitos, o una URL \"GS1 Digital Link\" basada en dicha cadena. El componente numérico también debe tener un dígito de verificación GS1 válido y cumplir con las otras reglas para GTINs válidos. El relleno a la izquierda de los valores GTIN no es requerido ni recomendado. La propiedad GTIN generaliza las propiedades anteriores gtin8, gtin12, gtin13 y gtin14. Las especificaciones del enlace digital GS1 expresan los GTINs como URLs (URIs, IRIs, etc.). Los enlaces digitales deben ser poblados en el atributo hasGS1DigitalLink. Tenga en cuenta también que esta es una definición de cómo incluir GTINs en datos de Schema.org, y no una definición de GTINs en general - consulte la documentación de GS1 para obtener detalles autorizados.",
        "it": "Un Global Trade Item Number (GTIN). I GTIN identificano gli articoli commerciali, inclusi prodotti e servizi, utilizzando codici di identificazione numerici. Un valore GTIN corretto dovrebbe essere un GTIN valido, il che significa che dovrebbe essere una stringa completamente numerica di 8, 12, 13 o 14 cifre, o un URL \"GS1 Digital Link\" basato su tale stringa. Il componente numerico dovrebbe anche avere una cifra di controllo GS1 valida e soddisfare le altre regole per i GTIN validi. Il riempimento a sinistra dei valori GTIN non è richiesto né incoraggiato. La proprietà GTIN generalizza le precedenti proprietà gtin8, gtin12, gtin13 e gtin14. Le specifiche del link digitale GS1 esprimono i GTIN come URL (URI, IRI, ecc.). I link digitali dovrebbero essere popolati nell'attributo hasGS1DigitalLink. Si noti inoltre che questa è una definizione di come includere i GTIN nei dati di Schema.org, e non una definizione di GTIN in generale - consultare la documentazione GS1 per dettagli autorevoli.",
        "de": "Eine Global Trade Item Number (GTIN). GTINs identifizieren Handelsartikel, einschließlich Produkte und Dienstleistungen, anhand numerischer Identifikationscodes. Ein korrekter GTIN-Wert sollte eine gültige GTIN sein, d.h. eine rein numerische Zeichenfolge von entweder 8, 12, 13 oder 14 Ziffern, oder eine \"GS1 Digital Link\"-URL, die auf einer solchen Zeichenfolge basiert. Die numerische Komponente sollte außerdem eine gültige GS1-Prüfziffer haben und die anderen Regeln für gültige GTINs erfüllen. Linksbündige Auffüllung der GTIN-Werte ist nicht erforderlich oder erwünscht. Die GTIN-Eigenschaft verallgemeinert die früheren Eigenschaften gtin8, gtin12, gtin13 und gtin14. Die GS1-Spezifikationen für digitale Links drücken GTINs als URLs (URIs, IRIs usw.) aus. Digitale Links sollten im Attribut hasGS1DigitalLink ausgefüllt werden. Beachten Sie auch, dass dies eine Definition dafür ist, wie GTINs in Schema.org-Daten aufgenommen werden, und keine Definition von GTINs im Allgemeinen – detaillierte Informationen finden Sie in der GS1-Dokumentation.",
        "fr": "Un numéro d'article commercial global (GTIN). Les GTIN identifient les articles commerciaux, y compris les produits et services, à l'aide de codes d'identification numériques. Une valeur GTIN correcte doit être un GTIN valide, ce qui signifie qu'elle doit être une chaîne entièrement numérique de 8, 12, 13 ou 14 chiffres, ou une URL \"GS1 Digital Link\" basée sur une telle chaîne. Le composant numérique doit également avoir un chiffre de contrôle GS1 valide et respecter les autres règles des GTIN valides. Le remplissage à gauche des valeurs GTIN n'est ni requis ni encouragé. La propriété GTIN généralise les propriétés antérieures gtin8, gtin12, gtin13 et gtin14. Les spécifications GS1 Digital Link expriment les GTIN sous forme d'URL (URI, IRI, etc.). Les liens numériques doivent être renseignés dans l'attribut hasGS1DigitalLink. Notez également qu'il s'agit d'une définition de la façon d'inclure les GTIN dans les données Schema.org, et non d'une définition des GTIN en général – consultez la documentation GS1 pour des détails faisant autorité."
      },
      "value_format": "GTIN"
    },
    "gtin12": {
      "attribute_kind": [
        "text"
      ],
      "name": "gtin12",
      "title": {
        "en": "Gtin12",
        "pt": "GTIN-12",
        "es": "GTIN-12",
        "it": "GTIN-12",
        "de": "GTIN-12",
        "fr": "GTIN-12"
      },
      "description": {
        "en": "The GTIN-12 code of the product, or the product to which the offer refers. The GTIN-12 is the 12-digit GS1 Identification Key composed of a U.P.C. Company Prefix, Item Reference, and Check Digit used to identify trade items. See GS1 GTIN Summary for more details.",
        "pt": "O código GTIN-12 do produto, ou do produto ao qual a oferta se refere. O GTIN-12 é a chave de identificação GS1 de 12 dígitos composta por um Prefixo de Empresa U.P.C., Referência de Item e Dígito de Verificação usado para identificar itens comerciais. Veja o Resumo do GTIN da GS1 para mais detalhes.",
        "es": "El código GTIN-12 del producto, o del producto al que se refiere la oferta. El GTIN-12 es la clave de identificación GS1 de 12 dígitos compuesta por un prefijo de empresa U.P.C., referencia de artículo y dígito de control utilizado para identificar artículos comerciales. Consulte el resumen de GTIN de GS1 para obtener más detalles.",
        "it": "Il codice GTIN-12 del prodotto, o del prodotto a cui si riferisce l'offerta. Il GTIN-12 è la chiave di identificazione GS1 a 12 cifre composta da un prefisso aziendale U.P.C., riferimento articolo e cifra di controllo utilizzata per identificare gli articoli commerciali. Vedere il riepilogo GTIN di GS1 per maggiori dettagli.",
        "de": "Der GTIN-12-Code des Produkts oder des Produkts, auf das sich das Angebot bezieht. Die GTIN-12 ist der 12-stellige GS1-Identifikationsschlüssel, der aus einem U.P.C.-Firmenpräfix, einer Artikelreferenz und einer Prüfziffer besteht, die zur Identifizierung von Handelsartikeln verwendet werden. Weitere Einzelheiten finden Sie in der GS1 GTIN-Zusammenfassung.",
        "fr": "Le code GTIN-12 du produit, ou du produit auquel l'offre se réfère. Le GTIN-12 est la clé d'identification GS1 à 12 chiffres composée d'un préfixe d'entreprise U.P.C., d'une référence d'article et d'un chiffre de contrôle utilisée pour identifier les articles commerciaux. Voir le résumé GS1 GTIN pour plus de détails."
      },
      "value_format": "GTIN"
    },
    "gtin13": {
      "attribute_kind": [
        "text"
      ],
      "name": "gtin13",
      "title": {
        "en": "Gtin13",
        "pt": "GTIN-13",
        "es": "GTIN-13",
        "it": "GTIN-13",
        "de": "GTIN-13",
        "fr": "GTIN-13"
      },
      "description": {
        "en": "The GTIN-13 code of the product, or the product to which the offer refers. This is equivalent to 13-digit ISBN codes and EAN UCC-13. Former 12-digit UPC codes can be converted into a GTIN-13 code by simply adding a preceding zero. See GS1 GTIN Summary for more details.",
        "pt": "O código GTIN-13 do produto ou do produto a que a oferta se refere. Isso é equivalente aos códigos ISBN de 13 dígitos e EAN UCC-13. Os antigos códigos UPC de 12 dígitos podem ser convertidos em um código GTIN-13 simplesmente adicionando um zero precedente. Consulte o Resumo GTIN do GS1 para obter mais detalhes.",
        "es": "El código GTIN-13 del producto o del producto al que se refiere la oferta. Esto es equivalente a los códigos ISBN de 13 dígitos y EAN UCC-13. Los antiguos códigos UPC de 12 dígitos se pueden convertir en un código GTIN-13 simplemente agregando un cero precedente. Consulte el Resumen GTIN de GS1 para obtener más detalles.",
        "it": "Il codice GTIN-13 del prodotto o del prodotto a cui si riferisce l'offerta. Questo è equivalente ai codici ISBN a 13 cifre e EAN UCC-13. I precedenti codici UPC a 12 cifre possono essere convertiti in un codice GTIN-13 semplicemente aggiungendo uno zero precedente. Per maggiori dettagli, fare riferimento al riepilogo GS1 GTIN.",
        "de": "Der GTIN-13-Code des Produkts oder des Produkts, auf das sich das Angebot bezieht. Dies entspricht 13-stelligen ISBN-Codes und EAN UCC-13. Ehemalige 12-stellige UPC-Codes können durch einfaches Hinzufügen einer führenden Null in einen GTIN-13-Code umgewandelt werden. Weitere Details finden Sie in der GS1 GTIN-Zusammenfassung.",
        "fr": "Le code GTIN-13 du produit, ou du produit auquel l'offre se réfère. Ceci est équivalent aux codes ISBN à 13 chiffres et EAN UCC-13. Les anciens codes UPC à 12 chiffres peuvent être convertis en un code GTIN-13 en ajoutant simplement un zéro précédent. Consultez le résumé GTIN de GS1 pour plus de détails."
      },
      "value_format": "GTIN"
    },
    "gtin14": {
      "attribute_kind": [
        "text"
      ],
      "name": "gtin14",
      "title": {
        "en": "Gtin14",
        "pt": "GTIN-14",
        "es": "GTIN-14",
        "it": "GTIN-14",
        "de": "GTIN-14",
        "fr": "GTIN-14"
      },
      "description": {
        "en": "The GTIN-14 code of the product, or the product to which the offer refers. See GS1 GTIN Summary for more details.",
        "pt": "O código GTIN-14 do produto, ou do produto ao qual a oferta se refere. Veja o Resumo do GTIN da GS1 para mais detalhes.",
        "es": "El código GTIN-14 del producto, o del producto al que se refiere la oferta. Consulte el resumen de GTIN de GS1 para obtener más detalles.",
        "it": "Il codice GTIN-14 del prodotto, o del prodotto a cui si riferisce l'offerta. Vedere il riepilogo GTIN di GS1 per maggiori dettagli.",
        "de": "Der GTIN-14-Code des Produkts oder des Produkts, auf das sich das Angebot bezieht. Weitere Einzelheiten finden Sie in der GS1 GTIN-Zusammenfassung.",
        "fr": "Le code GTIN-14 du produit, ou du produit auquel l'offre se réfère. Voir le résumé GS1 GTIN pour plus de détails."
      },
      "value_format": "GTIN"
    },
    "gtin8": {
      "attribute_kind": [
        "text"
      ],
      "name": "gtin8",
      "title": {
        "en": "Gtin8",
        "pt": "GTIN-8",
        "es": "GTIN-8",
        "it": "GTIN-8",
        "de": "GTIN-8",
        "fr": "GTIN-8"
      },
      "description": {
        "en": "The GTIN-8 code of the product, or the product to which the offer refers. This code is also known as EAN/UCC-8 or 8-digit EAN. See GS1 GTIN Summary for more details.",
        "pt": "O código GTIN-8 do produto, ou do produto ao qual a oferta se refere. Este código também é conhecido como EAN/UCC-8 ou EAN de 8 dígitos. Veja o Resumo do GTIN da GS1 para mais detalhes.",
        "es": "El código GTIN-8 del producto, o del producto al que se refiere la oferta. Este código también se conoce como EAN/UCC-8 o EAN de 8 dígitos. Consulte el resumen de GTIN de GS1 para obtener más detalles.",
        "it": "Il codice GTIN-8 del prodotto, o del prodotto a cui si riferisce l'offerta. Questo codice è anche conosciuto come EAN/UCC-8 o EAN a 8 cifre. Vedere il riepilogo GTIN di GS1 per maggiori dettagli.",
        "de": "Der GTIN-8-Code des Produkts oder des Produkts, auf das sich das Angebot bezieht. Dieser Code ist auch als EAN/UCC-8 oder 8-stellige EAN bekannt. Weitere Einzelheiten finden Sie in der GS1 GTIN-Zusammenfassung.",
        "fr": "Le code GTIN-8 du produit, ou du produit auquel l'offre se réfère. Ce code est également connu sous le nom d'EAN/UCC-8 ou d'EAN à 8 chiffres. Voir le résumé GS1 GTIN pour plus de détails."
      },
      "value_format": "GTIN"
    },
    "mpn": {
      "attribute_kind": [
        "text"
      ],
      "name": "mpn",
      "title": {
        "en": "Mpn",
        "pt": "MPN",
        "es": "Mpn",
        "it": "Mpn",
        "de": "Mpn",
        "fr": "Mpn"
      },
      "description": {
        "en": "The Manufacturer Part Number (MPN) of the product, or the product to which the offer refers.",
        "pt": "O Número de Peça do Fabricante (MPN) do produto ou do produto ao qual a oferta se refere.",
        "es": "El Número de Pieza del Fabricante (MPN) del producto o del producto al que se refiere la oferta.",
        "it": "Il Numero di Parte del Produttore (MPN) del prodotto, o del prodotto a cui si riferisce l'offerta.",
        "de": "Die Herstellerartikelnummer (MPN) des Produkts oder des Produkts, auf das sich das Angebot bezieht.",
        "fr": "Le numéro de pièce du fabricant (MPN) du produit, ou du produit auquel l'offre se réfère."
      }
    },
    "nsn": {
      "attribute_kind": [
        "text"
      ],
      "name": "nsn",
      "title": {
        "en": "Nsn",
        "pt": "NSN",
        "es": "NSN",
        "it": "NSN",
        "de": "NSN",
        "fr": "NSN"
      },
      "description": {
        "en": "Indicates the NATO stock number (nsn) of a Product.",
        "pt": "Indica o número de estoque da OTAN (NSN) de um produto.",
        "es": "Indica el número de stock de la OTAN (NSN) de un producto.",
        "it": "Indica il numero di stock NATO (NSN) di un prodotto.",
        "de": "Gibt die NATO-Bestandsnummer (NSN) eines Produkts an.",
        "fr": "Indique le numéro de stock de l'OTAN (NSN) d'un produit."
      }
    },
    "productID": {
      "attribute_kind": [
        "text"
      ],
      "name": "productID",
      "title": {
        "en": "Product I D",
        "pt": "ID do Produto",
        "es": "ID de Producto",
        "it": "ID Prodotto",
        "de": "Produkt-ID",
        "fr": "ID Produit"
      },
      "description": {
        "en": "The product identifier, such as ISBN. For example: ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```.",
        "pt": "O identificador do produto, como o ISBN. Por exemplo: ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```.",
        "es": "El identificador del producto, como el ISBN. Por ejemplo: ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```.",
        "it": "L'identificatore del prodotto, come l'ISBN. Ad esempio: ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```.",
        "de": "Die Produktkennung, z.B. ISBN. Zum Beispiel: ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```.",
        "fr": "L'identifiant du produit, tel que l'ISBN. Par exemple : ``` meta itemprop=\"productID\" content=\"isbn:123-456-789\" ```."
      }
    },
    "sku": {
      "attribute_kind": [
        "text"
      ],
      "name": "sku",
      "title": {
        "en": "Sku",
        "pt": "SKU",
        "es": "SKU",
        "it": "SKU",
        "de": "SKU",
        "fr": "SKU"
      },
      "description": {
        "en": "The Stock Keeping Unit (SKU), i.e. a merchant-specific identifier for a product or service, or the product to which the offer refers.",
        "pt": "A Unidade de Manutenção de Estoque (SKU), ou seja, um identificador específico do comerciante para um produto ou serviço, ou o produto ao qual a oferta se refere.",
        "es": "La Unidad de Mantenimiento de Existencias (SKU), es decir, un identificador específico del comerciante para un producto o servicio, o el producto al que se refiere la oferta.",
        "it": "La Stock Keeping Unit (SKU), ovvero un identificatore specifico del commerciante per un prodotto o servizio, o il prodotto a cui si riferisce l'offerta.",
        "de": "Die Stock Keeping Unit (SKU), d.h. eine händlerspezifische Kennung für ein Produkt oder eine Dienstleistung oder das Produkt, auf das sich das Angebot bezieht.",
        "fr": "L'unité de gestion des stocks (SKU), c'est-à-dire un identifiant spécifique au commerçant pour un produit ou un service, ou le produit auquel l'offre se réfère."
      }
    },
    "category": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "category",
      "title": {
        "en": "Category",
        "pt": "Categoria",
        "es": "Categoría",
        "it": "Categoria",
        "de": "Kategorie",
        "fr": "Catégorie"
      },
      "description": {
        "en": "A category for the item. Greater signs or slashes can be used to informally indicate a category hierarchy.",
        "pt": "Uma categoria para o item. Sinais de maior ou barras podem ser usados para indicar informalmente uma hierarquia de categorias.",
        "es": "Una categoría para el artículo. Se pueden usar signos de mayor o barras para indicar informalmente una jerarquía de categorías.",
        "it": "Una categoria per l'articolo. I segni di maggiore o le barre possono essere usati per indicare informalmente una gerarchia di categorie.",
        "de": "Eine Kategorie für den Artikel. Größere Zeichen oder Schrägstriche können verwendet werden, um informell eine Kategoriehierarchie anzuzeigen.",
        "fr": "Une catégorie pour l'article. Des signes 'supérieur à' ou des barres obliques peuvent être utilisés pour indiquer informellement une hiérarchie de catégories."
      },
      "pointer": {
        "target_entity": [
          "PhysicalActivityCategory",
          "CategoryCode",
          "Thing"
        ]
      }
    },
    "keywords": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "keywords",
      "title": {
        "en": "Keywords",
        "pt": "Palavras-chave",
        "es": "Palabras clave",
        "it": "Parole chiave",
        "de": "Schlüsselwörter",
        "fr": "Mots-clés"
      },
      "description": {
        "en": "Keywords or tags used to describe some item. Multiple textual entries in a keywords list are typically delimited by commas, or by repeating the property.",
        "pt": "Palavras-chave ou tags usadas para descrever um item. Múltiplas entradas textuais em uma lista de palavras-chave são tipicamente delimitadas por vírgulas, ou repetindo a propriedade.",
        "es": "Palabras clave o etiquetas utilizadas para describir un elemento. Las múltiples entradas textuales en una lista de palabras clave suelen estar delimitadas por comas o repitiendo la propiedad.",
        "it": "Parole chiave o tag utilizzati per descrivere un elemento. Le voci testuali multiple in un elenco di parole chiave sono tipicamente delimitate da virgole, o ripetendo la proprietà.",
        "de": "Keywords oder Tags, die zur Beschreibung eines Artikels verwendet werden. Mehrere texteingaben in einer Keyword-Liste werden typischerweise durch Kommas oder durch Wiederholung der Eigenschaft getrennt.",
        "fr": "Mots-clés ou balises utilisés pour décrire un élément. Les entrées textuelles multiples dans une liste de mots-clés sont généralement délimitées par des virgules ou par la répétition de la propriété."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "hasGS1DigitalLink": {
      "attribute_kind": [
        "url"
      ],
      "name": "hasGS1DigitalLink",
      "title": {
        "en": "Has G S1 Digital Link",
        "pt": "Tem GS1 Digital Link",
        "es": "Tiene GS1 Digital Link",
        "it": "Ha link digitale GS1",
        "de": "Hat GS1 Digital Link",
        "fr": "A un lien numérique GS1"
      },
      "description": {
        "en": "The GS1 digital link associated with the object. This URL should conform to the particular requirements of digital links. The link should only contain the Application Identifiers (AIs) that are relevant for the entity being annotated, for instance a Product or an Organization, and for the correct granularity. In particular, for products:A Digital Link that contains a serial number (AI 21) should only be present on instances of IndividualProductA Digital Link that contains a lot number (AI 10) should be annotated as SomeProduct if only products from that lot are sold, or IndividualProduct if there is only a specific product.A Digital Link that contains a global model number (AI 8013) should be attached to a Product or a ProductModel. Other item types should be adapted similarly.",
        "pt": "O GS1 digital link associado ao objeto. Este URL deve estar em conformidade com os requisitos particulares dos links digitais. O link deve conter apenas os Application Identifiers (AIs) que são relevantes para a entidade que está sendo anotada, por exemplo, um Product ou uma Organization, e para a granularidade correta. Em particular, para produtos: Um Digital Link que contém um número de série (AI 21) deve estar presente apenas em instâncias de IndividualProduct. Um Digital Link que contém um número de lote (AI 10) deve ser anotado como SomeProduct se apenas produtos desse lote forem vendidos, ou IndividualProduct se houver apenas um produto específico. Um Digital Link que contém um global model number (AI 8013) deve ser anexado a um Product ou a um ProductModel. Outros tipos de item devem ser adaptados de forma semelhante.",
        "es": "El enlace digital GS1 asociado al objeto. Esta URL debe ajustarse a los requisitos particulares de los enlaces digitales. El enlace solo debe contener los Application Identifiers (AIs) que sean relevantes para la entidad que se está anotando, por ejemplo, un Product o una Organization, y para la granularidad correcta. En particular, para los productos: un Digital Link que contiene un número de serie (AI 21) solo debe estar presente en instancias de IndividualProduct. un Digital Link que contiene un número de lote (AI 10) debe ser anotado como SomeProduct si solo se venden productos de ese lote, o IndividualProduct si solo hay un producto específico. un Digital Link que contiene un global model number (AI 8013) debe ser adjuntado a un Product o a un ProductModel. Otros tipos de artículos deben adaptarse de manera similar.",
        "it": "Il GS1 digital link associato all'oggetto. Questo URL dovrebbe conformarsi ai requisiti particolari dei link digitali. Il link dovrebbe contenere solo gli Application Identifiers (AI) che sono rilevanti per l'entità che viene annotata, ad esempio un Product o un'Organization, e per la granularità corretta. In particolare, per i prodotti: un Digital Link che contiene un numero di serie (AI 21) dovrebbe essere presente solo su istanze di IndividualProduct. un Digital Link che contiene un numero di lotto (AI 10) dovrebbe essere annotato come SomeProduct se vengono venduti solo prodotti di quel lotto, o IndividualProduct se c'è solo un prodotto specifico. un Digital Link che contiene un global model number (AI 8013) dovrebbe essere allegato a un Product o a un ProductModel. Altri tipi di articoli dovrebbero essere adattati in modo simile.",
        "de": "Der GS1 Digital Link, der mit dem Objekt verknüpft ist. Diese URL sollte den besonderen Anforderungen von digitalen Links entsprechen. Der Link sollte nur die Application Identifiers (AIs) enthalten, die für die zu annotierende Entität relevant sind, z. B. ein Product oder eine Organization, und für die korrekte Granularität. Insbesondere für Produkte: Ein Digital Link, der eine Seriennummer (AI 21) enthält, sollte nur bei Instanzen von IndividualProduct vorhanden sein. Ein Digital Link, der eine Chargennummer (AI 10) enthält, sollte als SomeProduct annotiert werden, wenn nur Produkte dieser Charge verkauft werden, oder als IndividualProduct, wenn es nur ein bestimmtes Produkt gibt. Ein Digital Link, der eine globale Modellnummer (AI 8013) enthält, sollte an ein Product oder ein ProductModel angehängt werden. Andere Artikeltypen sollten entsprechend angepasst werden.",
        "fr": "Le GS1 digital link associé à l'objet. Cette URL doit être conforme aux exigences particulières des liens numériques. Le lien ne doit contenir que les Application Identifiers (AI) pertinents pour l'entité annotée, par exemple un Product ou une Organization, et pour la bonne granularité. En particulier, pour les produits : un Digital Link qui contient un numéro de série (AI 21) ne doit être présent que sur les instances d'IndividualProduct. un Digital Link qui contient un numéro de lot (AI 10) doit être annoté comme SomeProduct si seuls les produits de ce lot sont vendus, ou IndividualProduct s'il n'y a qu'un produit spécifique. un Digital Link qui contient un global model number (AI 8013) doit être attaché à un Product ou un ProductModel. D'autres types d'articles doivent être adaptés de manière similaire."
      }
    },
    "asin": {
      "attribute_kind": [
        "url",
        "text"
      ],
      "name": "asin",
      "title": {
        "en": "Asin",
        "pt": "Asin",
        "es": "Asin",
        "it": "Asin",
        "de": "Asin",
        "fr": "Asin"
      },
      "description": {
        "en": "An Amazon Standard Identification Number (ASIN) is a 10-character alphanumeric unique identifier assigned by Amazon.com and its partners for product identification within the Amazon organization (summary from Wikipedia's article). Note also that this is a definition for how to include ASINs in Schema.org data, and not a definition of ASINs in general - see documentation from Amazon for authoritative details. ASINs are most commonly encoded as text strings, but the [asin] property supports URL/URI as potential values too.",
        "pt": "Um Número de Identificação Padrão da Amazon (ASIN) é um identificador alfanumérico exclusivo de 10 caracteres atribuído pela Amazon.com e seus parceiros para identificação de produtos dentro da organização Amazon (resumo do artigo da Wikipédia). Observe também que esta é uma definição de como incluir ASINs em dados do Schema.org, e não uma definição de ASINs em geral - consulte a documentação da Amazon para detalhes autorizados. ASINs são mais comumente codificados como cadeias de texto, mas a propriedade [asin] também suporta URL/URI como valores potenciais.",
        "es": "Un Número de Identificación Estándar de Amazon (ASIN) es un identificador alfanumérico único de 10 caracteres asignado por Amazon.com y sus socios para la identificación de productos dentro de la organización de Amazon (resumen del artículo de Wikipedia). Tenga en cuenta también que esta es una definición de cómo incluir ASIN en los datos de Schema.org, y no una definición de ASIN en general; consulte la documentación de Amazon para obtener detalles autorizados. Los ASIN se codifican más comúnmente como cadenas de texto, pero la propiedad [asin] también admite URL/URI como valores potenciales.",
        "it": "Un numero di identificazione standard Amazon (ASIN) è un identificatore alfanumerico univoco di 10 caratteri assegnato da Amazon.com e dai suoi partner per l'identificazione del prodotto all'interno dell'organizzazione Amazon (riassunto dall'articolo di Wikipedia). Si noti inoltre che questa è una definizione su come includere gli ASIN nei dati di Schema.org, e non una definizione di ASIN in generale - consultare la documentazione di Amazon per dettagli autorevoli. Gli ASIN sono più comunemente codificati come stringhe di testo, ma la proprietà [asin] supporta anche URL/URI come valori potenziali.",
        "de": "Eine Amazon Standard Identification Number (ASIN) ist eine 10-stellige alphanumerische eindeutige Kennung, die von Amazon.com und seinen Partnern zur Produktidentifizierung innerhalb der Amazon-Organisation zugewiesen wird (Zusammenfassung aus dem Wikipedia-Artikel). Beachten Sie auch, dass dies eine Definition für die Einbindung von ASINs in Schema.org-Daten ist und keine Definition von ASINs im Allgemeinen – detaillierte Informationen finden Sie in der Amazon-Dokumentation. ASINs werden am häufigsten als Textzeichenfolgen codiert, aber die [asin]-Eigenschaft unterstützt auch URL/URI als potenzielle Werte.",
        "fr": "Un numéro d'identification standard Amazon (ASIN) est un identifiant alphanumérique unique de 10 caractères attribué par Amazon.com et ses partenaires pour l'identification des produits au sein de l'organisation Amazon (résumé de l'article de Wikipédia). Notez également qu'il s'agit d'une définition de la façon d'inclure les ASIN dans les données de Schema.org, et non d'une définition des ASIN en général - consultez la documentation d'Amazon pour des détails autorisés. Les ASIN sont le plus souvent encodés sous forme de chaînes de texte, mais la propriété [asin] prend également en charge les URL/URI comme valeurs potentielles."
      }
    },
    "award": {
      "attribute_kind": [
        "text"
      ],
      "name": "award",
      "title": {
        "en": "Award",
        "pt": "Prêmio",
        "es": "Premio",
        "it": "Premio",
        "de": "Auszeichnung",
        "fr": "Prix"
      },
      "description": {
        "en": "An award won by or for this item.",
        "pt": "Um prêmio ganho por ou para este item.",
        "es": "Un premio ganado por o para este artículo.",
        "it": "Un premio vinto da o per questo articolo.",
        "de": "Eine Auszeichnung, die von oder für diesen Artikel gewonnen wurde.",
        "fr": "Un prix remporté par ou pour cet article."
      }
    },
    "color": {
      "attribute_kind": [
        "text"
      ],
      "name": "color",
      "title": {
        "en": "Color",
        "pt": "Cor",
        "es": "Color",
        "it": "Colore",
        "de": "Farbe",
        "fr": "Couleur"
      },
      "description": {
        "en": "The color of the product.",
        "pt": "A cor do produto.",
        "es": "El color del producto.",
        "it": "Il colore del prodotto.",
        "de": "Die Farbe des Produkts.",
        "fr": "La couleur du produit."
      }
    },
    "countryOfAssembly": {
      "attribute_kind": [
        "text"
      ],
      "name": "countryOfAssembly",
      "title": {
        "en": "Country Of Assembly",
        "pt": "País de Montagem",
        "es": "País de Montaje",
        "it": "Paese di Assemblaggio",
        "de": "Herstellungsland",
        "fr": "Pays d'Assemblage"
      },
      "description": {
        "en": "The place where the product was assembled.",
        "pt": "O local onde o produto foi montado.",
        "es": "El lugar donde se ensambló el producto.",
        "it": "Il luogo in cui il prodotto è stato assemblato.",
        "de": "Der Ort, an dem das Produkt zusammengebaut wurde.",
        "fr": "Le lieu où le produit a été assemblé."
      }
    },
    "countryOfLastProcessing": {
      "attribute_kind": [
        "text"
      ],
      "name": "countryOfLastProcessing",
      "title": {
        "en": "Country Of Last Processing",
        "pt": "País da Última Processamento",
        "es": "País del Último Procesamiento",
        "it": "Paese dell'Ultima Elaborazione",
        "de": "Land der letzten Verarbeitung",
        "fr": "Pays du Dernier Traitement"
      },
      "description": {
        "en": "The place where the item (typically Product) was last processed and tested before importation.",
        "pt": "O local onde o item (normalmente Produto) foi processado e testado pela última vez antes da importação.",
        "es": "El lugar donde el artículo (típicamente Producto) fue procesado y probado por última vez antes de la importación.",
        "it": "Il luogo in cui l'articolo (tipicamente Prodotto) è stato elaborato e testato l'ultima volta prima dell'importazione.",
        "de": "Der Ort, an dem der Artikel (typischerweise ein Produkt) vor dem Import zuletzt verarbeitet und getestet wurde.",
        "fr": "Le lieu où l'article (généralement un produit) a été traité et testé pour la dernière fois avant l'importation."
      }
    },
    "inProductGroupWithID": {
      "attribute_kind": [
        "text"
      ],
      "name": "inProductGroupWithID",
      "title": {
        "en": "In Product Group With I D",
        "pt": "No Grupo de Produtos com ID",
        "es": "En el grupo de productos con ID",
        "it": "Nel Gruppo di Prodotti Con ID",
        "de": "In Produktgruppe mit ID",
        "fr": "Dans le groupe de produits avec ID"
      },
      "description": {
        "en": "Indicates the productGroupID for a ProductGroup that this product isVariantOf.",
        "pt": "Indica o productGroupID para um ProductGroup do qual este produto é um isVariantOf.",
        "es": "Indica el productGroupID para un ProductGroup del que este producto es isVariantOf.",
        "it": "Indica il productGroupID per un ProductGroup di cui questo prodotto è isVariantOf.",
        "de": "Gibt die productGroupID für eine Produktgruppe an, von der dieses Produkt eine Variante ist.",
        "fr": "Indique le productGroupID pour un ProductGroup dont ce produit est isVariantOf."
      }
    },
    "isFamilyFriendly": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isFamilyFriendly",
      "title": {
        "en": "Is Family Friendly",
        "pt": "É Familiar",
        "es": "Es Familiar",
        "it": "È Familiare",
        "de": "Ist Familienfreundlich",
        "fr": "Est Familial"
      },
      "description": {
        "en": "Indicates whether this content is family friendly.",
        "pt": "Indica se este conteúdo é familiar.",
        "es": "Indica si este contenido es familiar.",
        "it": "Indica se questo contenuto è familiare.",
        "de": "Gibt an, ob dieser Inhalt familienfreundlich ist.",
        "fr": "Indique si ce contenu est familial."
      }
    },
    "mobileUrl": {
      "attribute_kind": [
        "text"
      ],
      "name": "mobileUrl",
      "title": {
        "en": "Mobile Url",
        "pt": "URL Móvel",
        "es": "URL Móvil",
        "it": "URL Mobile",
        "de": "Mobile URL",
        "fr": "URL Mobile"
      },
      "description": {
        "en": "The mobileUrl property is provided for specific situations in which data consumers need to determine whether one of several provided URLs is a dedicated 'mobile site'. To discourage over-use, and reflecting intial usecases, the property is expected only on Product and Offer, rather than Thing. The general trend in web technology is towards responsive design in which content can be flexibly adapted to a wide range of browsing environments. Pages and sites referenced with the long-established url property should ideally also be usable on a wide variety of devices, including mobile phones. In most cases, it would be pointless and counter productive to attempt to update all url markup to use mobileUrl for more mobile-oriented pages. The property is intended for the case when items (primarily Product and Offer) have extra URLs hosted on an additional \"mobile site\" alongside the main one. It should not be taken as an endorsement of this publication style.",
        "pt": "A propriedade mobileUrl é fornecida para situações específicas em que os consumidores de dados precisam determinar se um dos vários URLs fornecidos é um 'site móvel' dedicado. Para desencorajar o uso excessivo e refletir os casos de uso iniciais, espera-se que a propriedade esteja apenas em Product e Offer, em vez de Thing. A tendência geral na tecnologia web é em direção ao design responsivo, no qual o conteúdo pode ser flexivelmente adaptado a uma ampla gama de ambientes de navegação. Páginas e sites referenciados com a propriedade url há muito estabelecida também devem ser utilizáveis em uma ampla variedade de dispositivos, incluindo telefones celulares. Na maioria dos casos, seria inútil e contraproducente tentar atualizar toda a marcação de url para usar mobileUrl para páginas mais orientadas para dispositivos móveis. A propriedade destina-se ao caso em que os itens (principalmente Product e Offer) têm URLs extras hospedados em um 'site móvel' adicional ao lado do principal. Não deve ser tomado como um endosso desse estilo de publicação.",
        "es": "La propiedad mobileUrl se proporciona para situaciones específicas en las que los consumidores de datos necesitan determinar si una de varias URL proporcionadas es un 'sitio móvil' dedicado. Para desalentar el uso excesivo y reflejar los casos de uso iniciales, se espera que la propiedad esté solo en Product y Offer, en lugar de Thing. La tendencia general en la tecnología web es hacia el diseño responsivo, en el que el contenido se puede adaptar de forma flexible a una amplia gama de entornos de navegación. Las páginas y sitios web referenciados con la propiedad url establecida desde hace mucho tiempo también deberían ser utilizables en una amplia variedad de dispositivos, incluidos los teléfonos móviles. En la mayoría de los casos, sería inútil y contraproducente intentar actualizar todo el marcado de URL para usar mobileUrl para páginas más orientadas a dispositivos móviles. La propiedad está destinada al caso en que los elementos (principalmente Product y Offer) tienen URL adicionales alojadas en un 'sitio móvil' adicional junto al principal. No debe tomarse como un respaldo de este estilo de publicación.",
        "it": "La proprietà mobileUrl è fornita per situazioni specifiche in cui i consumatori di dati devono determinare se una delle diverse URL fornite è un 'sito mobile' dedicato. Per scoraggiare l'uso eccessivo e riflettere i casi d'uso iniziali, la proprietà è prevista solo su Product e Offer, piuttosto che su Thing. La tendenza generale nella tecnologia web è verso il design responsivo, in cui il contenuto può essere flessibilmente adattato a una vasta gamma di ambienti di navigazione. Le pagine e i siti Web referenziati con la proprietà URL a lungo stabilita dovrebbero idealmente essere utilizzabili anche su una vasta gamma di dispositivi, inclusi i telefoni cellulari. Nella maggior parte dei casi, sarebbe inutile e controproducente tentare di aggiornare tutto il markup URL per utilizzare mobileUrl per pagine più orientate al mobile. La proprietà è destinata al caso in cui gli articoli (principalmente Product e Offer) hanno URL extra ospitate su un 'sito mobile' aggiuntivo accanto a quello principale. Non dovrebbe essere intesa come un'approvazione di questo stile di pubblicazione.",
        "de": "Die mobileUrl-Eigenschaft wird für spezifische Situationen bereitgestellt, in denen Datenkonsumenten feststellen müssen, ob eine von mehreren bereitgestellten URLs eine dedizierte 'mobile Website' ist. Um eine übermäßige Nutzung zu vermeiden und die anfänglichen Anwendungsfälle widerzuspiegeln, wird die Eigenschaft nur für Product und Offer, nicht für Thing, erwartet. Der allgemeine Trend in der Webtechnologie geht in Richtung Responsive Design, bei dem Inhalte flexibel an eine Vielzahl von Browsing-Umgebungen angepasst werden können. Seiten und Websites, die mit der seit langem etablierten url-Eigenschaft referenziert werden, sollten idealerweise auch auf einer Vielzahl von Geräten, einschließlich Mobiltelefonen, nutzbar sein. In den meisten Fällen wäre es sinnlos und kontraproduktiv, alle url-Markierungen auf mobileUrl für mobilorientiertere Seiten zu aktualisieren. Die Eigenschaft ist für den Fall gedacht, dass Artikel (hauptsächlich Product und Offer) zusätzliche URLs auf einer zusätzlichen 'mobilen Website' neben der Hauptwebsite haben. Dies sollte nicht als Billigung dieses Veröffentlichungsstils verstanden werden.",
        "fr": "La propriété mobileUrl est fournie pour des situations spécifiques où les consommateurs de données doivent déterminer si l'une des plusieurs URL fournies est un « site mobile » dédié. Pour décourager une utilisation excessive et refléter les cas d'utilisation initiaux, la propriété est attendue uniquement sur Product et Offer, plutôt que sur Thing. La tendance générale de la technologie Web est vers la conception réactive, dans laquelle le contenu peut être adapté avec souplesse à un large éventail d'environnements de navigation. Les pages et les sites référencés avec la propriété url établie de longue date devraient idéalement être également utilisables sur une grande variété d'appareils, y compris les téléphones mobiles. Dans la plupart des cas, il serait inutile et contre-productif de tenter de mettre à jour tout le balisage url pour utiliser mobileUrl pour des pages plus orientées mobile. La propriété est destinée au cas où les éléments (principalement Product et Offer) ont des URL supplémentaires hébergées sur un « site mobile » supplémentaire à côté du principal. Elle ne doit pas être considérée comme une approbation de ce style de publication."
      }
    },
    "productionDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "productionDate",
      "title": {
        "en": "Production Date",
        "pt": "Data de Produção",
        "es": "Fecha de Producción",
        "it": "Data di Produzione",
        "de": "Produktionsdatum",
        "fr": "Date de Production"
      },
      "description": {
        "en": "The date of production of the item, e.g. vehicle.",
        "pt": "A data de produção do item, por exemplo, veículo.",
        "es": "La fecha de producción del artículo, por ejemplo, vehículo.",
        "it": "La data di produzione dell'articolo, ad esempio veicolo.",
        "de": "Das Produktionsdatum des Artikels, z.B. Fahrzeug.",
        "fr": "La date de production de l'article, par exemple un véhicule."
      }
    },
    "purchaseDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "purchaseDate",
      "title": {
        "en": "Purchase Date",
        "pt": "Data de Compra",
        "es": "Fecha de Compra",
        "it": "Data di Acquisto",
        "de": "Kaufdatum",
        "fr": "Date d'Achat"
      },
      "description": {
        "en": "The date the item, e.g. vehicle, was purchased by the current owner.",
        "pt": "A data em que o item, por exemplo, veículo, foi comprado pelo proprietário atual.",
        "es": "La fecha en que el artículo, por ejemplo, vehículo, fue comprado por el propietario actual.",
        "it": "La data in cui l'articolo, ad esempio un veicolo, è stato acquistato dall'attuale proprietario.",
        "de": "Das Datum, an dem der Gegenstand, z.B. Fahrzeug, vom aktuellen Eigentümer gekauft wurde.",
        "fr": "La date à laquelle l'article, par exemple un véhicule, a été acheté par le propriétaire actuel."
      }
    },
    "releaseDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "releaseDate",
      "title": {
        "en": "Release Date",
        "pt": "Data de Lançamento",
        "es": "Fecha de Lanzamiento",
        "it": "Data di Rilascio",
        "de": "Veröffentlichungsdatum",
        "fr": "Date de Publication"
      },
      "description": {
        "en": "The release date of a product or product model. This can be used to distinguish the exact variant of a product.",
        "pt": "A data de lançamento de um produto ou modelo de produto. Isso pode ser usado para distinguir a variante exata de um produto.",
        "es": "La fecha de lanzamiento de un producto o modelo de producto. Esto se puede usar para distinguir la variante exacta de un producto.",
        "it": "La data di rilascio di un prodotto o modello di prodotto. Questo può essere utilizzato per distinguere la variante esatta di un prodotto.",
        "de": "Das Veröffentlichungsdatum eines Produkts oder Produktmodells. Dies kann verwendet werden, um die genaue Variante eines Produkts zu unterscheiden.",
        "fr": "La date de sortie d'un produit ou d'un modèle de produit. Cela peut être utilisé pour distinguer la variante exacte d'un produit."
      }
    },
    "aggregateRating": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "aggregateRating",
      "title": {
        "en": "Aggregate Rating",
        "pt": "Avaliação Agregada",
        "es": "Calificación Agregada",
        "it": "Valutazione Aggregata",
        "de": "Gesamtbewertung",
        "fr": "Note agrégée"
      },
      "description": {
        "en": "The overall rating, based on a collection of reviews or ratings, of the item.",
        "pt": "A avaliação geral, baseada em uma coleção de críticas ou avaliações, do item.",
        "es": "La calificación general, basada en una colección de reseñas o calificaciones, del artículo.",
        "it": "La valutazione complessiva, basata su una raccolta di recensioni o valutazioni, dell'articolo.",
        "de": "Die Gesamtbewertung, basierend auf einer Sammlung von Rezensionen oder Bewertungen, des Artikels.",
        "fr": "L'évaluation globale, basée sur un ensemble d'avis ou de notations, de l'article."
      },
      "pointer": {
        "target_entity": "AggregateRating"
      }
    },
    "depth": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "depth",
      "title": {
        "en": "Depth",
        "pt": "Profundidade",
        "es": "Profundidad",
        "it": "Profondità",
        "de": "Tiefe",
        "fr": "Profondeur"
      },
      "description": {
        "en": "The depth of the item.",
        "pt": "A profundidade do item.",
        "es": "La profundidad del artículo.",
        "it": "La profondità dell'articolo.",
        "de": "Die Tiefe des Artikels.",
        "fr": "La profondeur de l'article."
      },
      "pointer": {
        "target_entity": [
          "Distance",
          "QuantitativeValue"
        ]
      }
    },
    "height": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "height",
      "title": {
        "en": "Height",
        "pt": "Altura",
        "es": "Altura",
        "it": "Altezza",
        "de": "Höhe",
        "fr": "Hauteur"
      },
      "description": {
        "en": "The height of the item.",
        "pt": "A altura do item.",
        "es": "La altura del artículo.",
        "it": "L'altezza dell'oggetto.",
        "de": "Die Höhe des Artikels.",
        "fr": "La hauteur de l'article."
      },
      "pointer": {
        "target_entity": [
          "QuantitativeValue",
          "Distance"
        ]
      }
    },
    "weight": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "weight",
      "title": {
        "en": "Weight",
        "pt": "Peso",
        "es": "Peso",
        "it": "Peso",
        "de": "Gewicht",
        "fr": "Poids"
      },
      "description": {
        "en": "The weight of the product or person.",
        "pt": "O peso do produto ou pessoa.",
        "es": "El peso del producto o persona.",
        "it": "Il peso del prodotto o della persona.",
        "de": "Das Gewicht des Produkts oder der Person.",
        "fr": "Le poids du produit ou de la personne."
      },
      "pointer": {
        "target_entity": [
          "Mass",
          "QuantitativeValue"
        ]
      }
    },
    "width": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "width",
      "title": {
        "en": "Width",
        "pt": "Largura",
        "es": "Ancho",
        "it": "Larghezza",
        "de": "Breite",
        "fr": "Largeur"
      },
      "description": {
        "en": "The width of the item.",
        "pt": "A largura do item.",
        "es": "El ancho del artículo.",
        "it": "La larghezza dell'elemento.",
        "de": "Die Breite des Artikels.",
        "fr": "La largeur de l'article."
      },
      "pointer": {
        "target_entity": [
          "QuantitativeValue",
          "Distance"
        ]
      }
    },
    "funding": {
      "attribute_kind": [
        "association"
      ],
      "name": "funding",
      "title": {
        "en": "Funding",
        "pt": "Financiamento",
        "es": "Financiación",
        "it": "Finanziamento",
        "de": "Finanzierung",
        "fr": "Financement"
      },
      "description": {
        "en": "A Grant that directly or indirectly provide funding or sponsorship for this item.",
        "pt": "Uma subvenção que direta ou indiretamente fornece financiamento ou patrocínio para este item.",
        "es": "Una subvención que directa o indirectamente proporciona financiación o patrocinio para este artículo.",
        "it": "Una sovvenzione che fornisce direttamente o indirettamente finanziamenti o sponsorizzazione per questo articolo.",
        "de": "Ein Zuschuss, der direkt oder indirekt Finanzierung oder Sponsoring für diesen Artikel bereitstellt.",
        "fr": "Une subvention qui fournit directement ou indirectement un financement ou un parrainage pour cet article."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Grant",
            "counterpart_association_att": "fundedItem"
          }
        ]
      }
    },
    "isVariantOf": {
      "attribute_kind": [
        "pointer",
        "association"
      ],
      "name": "isVariantOf",
      "title": {
        "en": "Is Variant Of",
        "pt": "É Variante de",
        "es": "Es Variante De",
        "it": "È Variante Di",
        "de": "Ist Variante Von",
        "fr": "Est une Variante de"
      },
      "description": {
        "en": "Indicates the kind of product that this is a variant of. In the case of ProductModel, this is a pointer (from a ProductModel) to a base product from which this product is a variant. It is safe to infer that the variant inherits all product features from the base model, unless defined locally. This is not transitive. In the case of a ProductGroup, the group description also serves as a template, representing a set of Products that vary on explicitly defined, specific dimensions only (so it defines both a set of variants, as well as which values distinguish amongst those variants). When used with ProductGroup, this property can apply to any Product included in the group.",
        "pt": "Indica o tipo de produto do qual este é uma variante. No caso do ProductModel, este é um ponteiro (de um ProductModel) para um produto base do qual este produto é uma variante. É seguro inferir que a variante herda todas as características do produto do modelo base, a menos que definidas localmente. Isso não é transitivo. No caso de um ProductGroup, a descrição do grupo também serve como um modelo, representando um conjunto de produtos que variam apenas em dimensões explicitamente definidas e específicas (portanto, define tanto um conjunto de variantes quanto quais valores as distinguem). Quando usado com ProductGroup, esta propriedade pode ser aplicada a qualquer produto incluído no grupo.",
        "es": "Indica el tipo de producto del que este es una variante. En el caso de ProductModel, este es un puntero (desde un ProductModel) a un producto base del cual este producto es una variante. Es seguro inferir que la variante hereda todas las características del producto del modelo base, a menos que se definan localmente. Esto no es transitivo. En el caso de un ProductGroup, la descripción del grupo también sirve como una plantilla, representando un conjunto de productos que varían solo en dimensiones explícitamente definidas y específicas (por lo que define tanto un conjunto de variantes, como qué valores distinguen entre esas variantes). Cuando se usa con ProductGroup, esta propiedad puede aplicarse a cualquier producto incluido en el grupo.",
        "it": "Indica il tipo di prodotto di cui questo è una variante. Nel caso di ProductModel, questo è un puntatore (da un ProductModel) a un prodotto base da cui questo prodotto è una variante. È sicuro inferire che la variante eredita tutte le caratteristiche del prodotto dal modello base, a meno che non siano definite localmente. Questo non è transitivo. Nel caso di un ProductGroup, la descrizione del gruppo serve anche come modello, rappresentando un insieme di prodotti che variano solo su dimensioni esplicitamente definite e specifiche (quindi definisce sia un insieme di varianti, sia quali valori distinguono tra queste varianti). Se usato con ProductGroup, questa proprietà può essere applicata a qualsiasi prodotto incluso nel gruppo.",
        "de": "Gibt die Art des Produkts an, von dem dies eine Variante ist. Im Fall eines ProductModel ist dies ein Verweis (von einem ProductModel) auf ein Basisprodukt, von dem dieses Produkt eine Variante ist. Es ist sicher davon auszugehen, dass die Variante alle Produkteigenschaften des Basismodells erbt, sofern nicht lokal definiert. Dies ist nicht transitiv. Im Fall einer Produktgruppe dient die Gruppenbeschreibung auch als Vorlage, die eine Reihe von Produkten darstellt, die nur in explizit definierten, spezifischen Dimensionen variieren (sie definiert also sowohl eine Reihe von Varianten als auch welche Werte diese Varianten unterscheiden). Bei Verwendung mit ProductGroup kann diese Eigenschaft auf jedes in der Gruppe enthaltene Produkt angewendet werden.",
        "fr": "Indique le type de produit dont il s'agit d'une variante. Dans le cas d'un ProductModel, il s'agit d'un pointeur (depuis un ProductModel) vers un produit de base dont ce produit est une variante. Il est sûr d'inférer que la variante hérite de toutes les caractéristiques du produit du modèle de base, sauf si elles sont définies localement. Ce n'est pas transitif. Dans le cas d'un ProductGroup, la description du groupe sert également de modèle, représentant un ensemble de produits qui varient uniquement sur des dimensions spécifiquement et explicitement définies (elle définit donc à la fois un ensemble de variantes, et les valeurs qui distinguent ces variantes). Lorsqu'elle est utilisée avec un ProductGroup, cette propriété peut s'appliquer à tout produit inclus dans le groupe."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ProductGroup",
            "counterpart_association_att": "hasVariant"
          }
        ]
      },
      "pointer": {
        "target_entity": "ProductModel"
      }
    },
    "offers": {
      "attribute_kind": [
        "association"
      ],
      "name": "offers",
      "title": {
        "en": "Offers",
        "pt": "Ofertas",
        "es": "Ofertas",
        "it": "Offerte",
        "de": "Angebote",
        "fr": "Offres"
      },
      "description": {
        "en": "An offer to provide this item&#x2014;for example, an offer to sell a product, rent the DVD of a movie, perform a service, or give away tickets to an event. Use businessFunction to indicate the kind of transaction offered, i.e. sell, lease, etc. This property can also be used to describe a Demand. While this property is listed as expected on a number of common types, it can be used in others. In that case, using a second type, such as Product or a subtype of Product, can clarify the nature of the offer.",
        "pt": "Uma oferta para fornecer este item – por exemplo, uma oferta para vender um produto, alugar o DVD de um filme, executar um serviço ou dar ingressos para um evento. Use businessFunction para indicar o tipo de transação oferecida, ou seja, vender, alugar, etc. Esta propriedade também pode ser usada para descrever uma Demanda. Embora esta propriedade esteja listada como esperada em vários tipos comuns, ela pode ser usada em outros. Nesse caso, o uso de um segundo tipo, como Produto ou um subtipo de Produto, pode esclarecer a natureza da oferta.",
        "es": "Una oferta para proporcionar este artículo, por ejemplo, una oferta para vender un producto, alquilar el DVD de una película, realizar un servicio o regalar entradas para un evento. Utilice businessFunction para indicar el tipo de transacción ofrecida, es decir, vender, arrendar, etc. Esta propiedad también se puede utilizar para describir una Demanda. Si bien esta propiedad figura como esperada en varios tipos comunes, se puede utilizar en otros. En ese caso, el uso de un segundo tipo, como Producto o un subtipo de Producto, puede aclarar la naturaleza de la oferta.",
        "it": "Un'offerta per fornire questo articolo, ad esempio un'offerta per vendere un prodotto, noleggiare il DVD di un film, eseguire un servizio o regalare biglietti per un evento. Utilizzare businessFunction per indicare il tipo di transazione offerta, cioè vendere, affittare, ecc. Questa proprietà può essere utilizzata anche per descrivere una Domanda. Sebbene questa proprietà sia elencata come prevista su un certo numero di tipi comuni, può essere utilizzata in altri. In tal caso, l'uso di un secondo tipo, come Prodotto o un sottotipo di Prodotto, può chiarire la natura dell'offerta.",
        "de": "Ein Angebot zur Bereitstellung dieses Artikels – zum Beispiel ein Angebot zum Verkauf eines Produkts, zur Miete der DVD eines Films, zur Erbringung einer Dienstleistung oder zur Vergabe von Eintrittskarten für eine Veranstaltung. Verwenden Sie businessFunction, um die Art der angebotenen Transaktion anzugeben, d.h. verkaufen, leasen usw. Diese Eigenschaft kann auch zur Beschreibung einer Nachfrage verwendet werden. Obwohl diese Eigenschaft bei einer Reihe von gängigen Typen erwartet wird, kann sie auch in anderen verwendet werden. In diesem Fall kann die Verwendung eines zweiten Typs, wie Produkt oder eines Untertyps von Produkt, die Art des Angebots verdeutlichen.",
        "fr": "Une offre de fournir cet article — par exemple, une offre de vendre un produit, de louer le DVD d'un film, de rendre un service ou de donner des billets pour un événement. Utilisez businessFunction pour indiquer le type de transaction proposée, c'est-à-dire vendre, louer, etc. Cette propriété peut également être utilisée pour décrire une Demande. Bien que cette propriété soit listée comme attendue sur un certain nombre de types courants, elle peut être utilisée dans d'autres. Dans ce cas, l'utilisation d'un deuxième type, tel que Produit ou un sous-type de Produit, peut clarifier la nature de l'offre."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Offer",
            "counterpart_association_att": "itemOffered"
          },
          {
            "counterpart_entity": "Demand",
            "counterpart_association_att": "itemOffered"
          }
        ]
      }
    },
    "additionalProperty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "additionalProperty",
      "title": {
        "en": "Additional Property",
        "pt": "Propriedade Adicional",
        "es": "Propiedad Adicional",
        "it": "Proprietà Aggiuntiva",
        "de": "Zusätzliche Eigenschaft",
        "fr": "Propriété Supplémentaire"
      },
      "description": {
        "en": "A property-value pair representing an additional characteristic of the entity, e.g. a product feature or another characteristic for which there is no matching property in schema.org. Note: Publishers should be aware that applications designed to use specific schema.org properties (e.g. https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) will typically expect such data to be provided using those properties, rather than using the generic property/value mechanism.",
        "pt": "Um par propriedade-valor que representa uma característica adicional da entidade, por exemplo, uma característica do produto ou outra característica para a qual não há uma propriedade correspondente em schema.org. Nota: Os editores devem estar cientes de que as aplicações projetadas para usar propriedades específicas do schema.org (por exemplo, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) normalmente esperam que tais dados sejam fornecidos usando essas propriedades, em vez de usar o mecanismo genérico de propriedade/valor.",
        "es": "Un par propiedad-valor que representa una característica adicional de la entidad, por ejemplo, una característica del producto u otra característica para la cual no hay una propiedad coincidente en schema.org. Nota: Los editores deben ser conscientes de que las aplicaciones diseñadas para usar propiedades específicas de schema.org (por ejemplo, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) normalmente esperarán que dichos datos se proporcionen usando esas propiedades, en lugar de usar el mecanismo genérico de propiedad/valor.",
        "it": "Una coppia proprietà-valore che rappresenta una caratteristica aggiuntiva dell'entità, ad esempio una caratteristica del prodotto o un'altra caratteristica per la quale non esiste una proprietà corrispondente in schema.org. Nota: Gli editori dovrebbero essere consapevoli che le applicazioni progettate per utilizzare proprietà specifiche di schema.org (ad esempio, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) in genere si aspettano che tali dati vengano forniti utilizzando tali proprietà, piuttosto che utilizzare il meccanismo generico proprietà/valore.",
        "de": "Ein Eigenschafts-Wert-Paar, das ein zusätzliches Merkmal der Entität darstellt, z. B. ein Produktmerkmal oder ein anderes Merkmal, für das es keine passende Eigenschaft in schema.org gibt. Hinweis: Publisher sollten sich bewusst sein, dass Anwendungen, die für die Verwendung spezifischer schema.org-Eigenschaften (z. B. https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) entwickelt wurden, in der Regel erwarten, dass solche Daten unter Verwendung dieser Eigenschaften bereitgestellt werden, anstatt den generischen Eigenschafts-/Wertmechanismus zu verwenden.",
        "fr": "Une paire propriété-valeur représentant une caractéristique supplémentaire de l'entité, par exemple une caractéristique de produit ou une autre caractéristique pour laquelle il n'existe pas de propriété correspondante dans schema.org. Remarque : Les éditeurs doivent être conscients que les applications conçues pour utiliser des propriétés schema.org spécifiques (par exemple, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) s'attendent généralement à ce que ces données soient fournies à l'aide de ces propriétés, plutôt que d'utiliser le mécanisme générique propriété/valeur."
      },
      "pointer": {
        "target_entity": "PropertyValue"
      }
    },
    "audience": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "audience",
      "title": {
        "en": "Audience",
        "pt": "Público",
        "es": "Audiencia",
        "it": "Pubblico",
        "de": "Zielgruppe",
        "fr": "Audience"
      },
      "description": {
        "en": "An intended audience, i.e. a group for whom something was created.",
        "pt": "Um público-alvo, ou seja, um grupo para o qual algo foi criado.",
        "es": "Una audiencia prevista, es decir, un grupo para el que se creó algo.",
        "it": "Un pubblico di destinazione, cioè un gruppo per il quale è stato creato qualcosa.",
        "de": "Eine beabsichtigte Zielgruppe, d.h. eine Gruppe, für die etwas erstellt wurde.",
        "fr": "Un public visé, c'est-à-dire un groupe pour lequel quelque chose a été créé."
      },
      "pointer": {
        "target_entity": "Audience"
      }
    },
    "colorSwatch": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "colorSwatch",
      "title": {
        "en": "Color Swatch",
        "pt": "Amostra de Cor",
        "es": "Muestra de Color",
        "it": "Campione Colore",
        "de": "Farbmuster",
        "fr": "Échantillon de Couleur"
      },
      "description": {
        "en": "A color swatch image, visualizing the color of a Product. Should match the textual description specified in the color property. This can be a URL or a fully described ImageObject.",
        "pt": "Uma imagem de amostra de cor, visualizando a cor de um produto. Deve corresponder à descrição textual especificada na propriedade 'color'. Pode ser um URL ou um ImageObject totalmente descrito.",
        "es": "Una imagen de muestra de color, que visualiza el color de un Producto. Debe coincidir con la descripción textual especificada en la propiedad 'color'. Puede ser una URL o un ImageObject completamente descrito.",
        "it": "Un'immagine campione colore, che visualizza il colore di un Prodotto. Dovrebbe corrispondere alla descrizione testuale specificata nella proprietà 'color'. Può essere un URL o un ImageObject completamente descritto.",
        "de": "Ein Farbmusterbild, das die Farbe eines Produkts visualisiert. Sollte der in der Eigenschaft „color“ angegebenen Textbeschreibung entsprechen. Dies kann eine URL oder ein vollständig beschriebenes ImageObject sein.",
        "fr": "Une image d'échantillon de couleur, visualisant la couleur d'un Produit. Doit correspondre à la description textuelle spécifiée dans la propriété 'color'. Il peut s'agir d'une URL ou d'un ImageObject entièrement décrit."
      },
      "pointer": {
        "target_entity": "ImageObject"
      }
    },
    "countryOfOrigin": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "countryOfOrigin",
      "title": {
        "en": "Country Of Origin",
        "pt": "País de Origem",
        "es": "País de origen",
        "it": "Paese di origine",
        "de": "Ursprungsland",
        "fr": "Pays d'origine"
      },
      "description": {
        "en": "The country of origin of something, including products as well as creative works such as movie and TV content. In the case of TV and movie, this would be the country of the principle offices of the production company or individual responsible for the movie. For other kinds of CreativeWork it is difficult to provide fully general guidance, and properties such as contentLocation and locationCreated may be more applicable. In the case of products, the country of origin of the product. The exact interpretation of this may vary by context and product type, and cannot be fully enumerated here.",
        "pt": "O país de origem de algo, incluindo produtos, bem como obras criativas, como conteúdo de filmes e TV. No caso de TV e filmes, este seria o país dos escritórios principais da produtora ou do indivíduo responsável pelo filme. Para outros tipos de CreativeWork, é difícil fornecer orientação totalmente geral e propriedades como contentLocation e locationCreated podem ser mais aplicáveis. No caso de produtos, o país de origem do produto. A interpretação exata disso pode variar de acordo com o contexto e o tipo de produto e não pode ser totalmente enumerada aqui.",
        "es": "El país de origen de algo, incluyendo productos, así como obras creativas como contenido de cine y televisión. En el caso de la televisión y el cine, este sería el país de las oficinas principales de la productora o del individuo responsable de la película. Para otros tipos de CreativeWork, es difícil proporcionar una guía totalmente general, y propiedades como contentLocation y locationCreated pueden ser más aplicables. En el caso de los productos, el país de origen del producto. La interpretación exacta de esto puede variar según el contexto y el tipo de producto, y no puede enumerarse completamente aquí.",
        "it": "Il paese di origine di qualcosa, inclusi i prodotti, nonché opere creative come contenuti cinematografici e televisivi. Nel caso di TV e film, questo sarebbe il paese degli uffici principali della società di produzione o dell'individuo responsabile del film. Per altri tipi di CreativeWork è difficile fornire una guida completamente generale e proprietà come contentLocation e locationCreated potrebbero essere più applicabili. Nel caso dei prodotti, il paese di origine del prodotto. L'interpretazione esatta di ciò può variare in base al contesto e al tipo di prodotto e non può essere completamente enumerata qui.",
        "de": "Das Herkunftsland von etwas, einschließlich Produkten sowie kreativen Werken wie Film- und TV-Inhalten. Im Falle von TV und Film wäre dies das Land der Hauptbüros der Produktionsfirma oder der für den Film verantwortlichen Person. Für andere Arten von CreativeWork ist es schwierig, eine vollständig allgemeine Anleitung zu geben, und Eigenschaften wie contentLocation und locationCreated können anwendbarer sein. Im Falle von Produkten das Herkunftsland des Produkts. Die genaue Interpretation kann je nach Kontext und Produkttyp variieren und kann hier nicht vollständig aufgeführt werden.",
        "fr": "Le pays d'origine de quelque chose, y compris des produits, ainsi que des œuvres créatives telles que le contenu cinématographique et télévisuel. Dans le cas de la télévision et du cinéma, ce serait le pays des bureaux principaux de la société de production ou de l'individu responsable du film. Pour d'autres types de CreativeWork, il est difficile de fournir des directives entièrement générales, et des propriétés telles que contentLocation et locationCreated peuvent être plus applicables. Dans le cas des produits, le pays d'origine du produit. L'interprétation exacte de cela peut varier selon le contexte et le type de produit, et ne peut être entièrement énumérée ici."
      },
      "pointer": {
        "target_entity": "Country"
      }
    },
    "displayLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "displayLocation",
      "title": {
        "en": "Display Location",
        "pt": "Local de Exibição",
        "es": "Ubicación de Visualización",
        "it": "Luogo di Visualizzazione",
        "de": "Anzeigeort",
        "fr": "Lieu d'affichage"
      },
      "description": {
        "en": "The location at which an item can be viewed or experienced in-person.",
        "pt": "O local onde um item pode ser visualizado ou experimentado pessoalmente.",
        "es": "La ubicación donde un artículo puede ser visto o experimentado en persona.",
        "it": "Il luogo in cui un elemento può essere visualizzato o sperimentato di persona.",
        "de": "Der Ort, an dem ein Gegenstand persönlich betrachtet oder erlebt werden kann.",
        "fr": "L'endroit où un article peut être visualisé ou expérimenté en personne."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "hasAdultConsideration": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasAdultConsideration",
      "title": {
        "en": "Has Adult Consideration",
        "pt": "Tem Consideração de Adulto",
        "es": "Tiene consideración de adulto",
        "it": "Ha considerazione per adulti",
        "de": "Hat Erwachsenen-Berücksichtigung",
        "fr": "A une considération pour adultes"
      },
      "description": {
        "en": "Used to tag an item to be intended or suitable for consumption or use by adults only.",
        "pt": "Usado para marcar um item como destinado ou adequado para consumo ou uso apenas por adultos.",
        "es": "Se utiliza para etiquetar un artículo como destinado o adecuado para el consumo o uso exclusivo de adultos.",
        "it": "Usato per etichettare un articolo come destinato o adatto al consumo o all'uso solo da parte di adulti.",
        "de": "Wird verwendet, um einen Artikel als ausschließlich für den Verzehr oder die Verwendung durch Erwachsene bestimmt oder geeignet zu kennzeichnen.",
        "fr": "Utilisé pour étiqueter un article comme destiné ou adapté à la consommation ou à l'utilisation par des adultes uniquement."
      },
      "pointer": {
        "target_entity": "AdultOrientedEnumeration"
      }
    },
    "hasCertification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasCertification",
      "title": {
        "en": "Has Certification",
        "pt": "Tem Certificação",
        "es": "Tiene Certificación",
        "it": "Ha Certificazione",
        "de": "Hat Zertifizierung",
        "fr": "A une Certification"
      },
      "description": {
        "en": "Certification information about a product, organization, service, place, or person.",
        "pt": "Informações de certificação sobre um produto, organização, serviço, local ou pessoa.",
        "es": "Información de certificación sobre un producto, organización, servicio, lugar o persona.",
        "it": "Informazioni di certificazione su un prodotto, un'organizzazione, un servizio, un luogo o una persona.",
        "de": "Zertifizierungsinformationen zu einem Produkt, einer Organisation, einem Dienst, einem Ort oder einer Person.",
        "fr": "Informations de certification concernant un produit, une organisation, un service, un lieu ou une personne."
      },
      "pointer": {
        "target_entity": "Certification"
      }
    },
    "hasEnergyConsumptionDetails": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasEnergyConsumptionDetails",
      "title": {
        "en": "Has Energy Consumption Details",
        "pt": "Tem Detalhes de Consumo de Energia",
        "es": "Tiene Detalles de Consumo de Energía",
        "it": "Ha Dettagli sul Consumo Energetico",
        "de": "Hat Energieverbrauchsdetails",
        "fr": "Dispose des Détails de Consommation d'Énergie"
      },
      "description": {
        "en": "Defines the energy efficiency Category (also known as \"class\" or \"rating\") for a product according to an international energy efficiency standard.",
        "pt": "Define a categoria de eficiência energética (também conhecida como \"classe\" ou \"classificação\") de um produto de acordo com um padrão internacional de eficiência energética.",
        "es": "Define la categoría de eficiencia energética (también conocida como \"clase\" o \"clasificación\") de un producto según un estándar internacional de eficiencia energética.",
        "it": "Definisce la categoria di efficienza energetica (nota anche come \"classe\" o \"classificazione\") per un prodotto secondo uno standard internazionale di efficienza energetica.",
        "de": "Definiert die Energieeffizienz-Kategorie (auch bekannt als „Klasse“ oder „Bewertung“) für ein Produkt gemäß einem internationalen Energieeffizienzstandard.",
        "fr": "Définit la catégorie d'efficacité énergétique (également connue sous le nom de \"classe\" ou \"note\") pour un produit selon une norme internationale d'efficacité énergétique."
      },
      "pointer": {
        "target_entity": "EnergyConsumptionDetails"
      }
    },
    "hasMeasurement": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasMeasurement",
      "title": {
        "en": "Has Measurement",
        "pt": "Possui Medida",
        "es": "Tiene Medida",
        "it": "Ha Misura",
        "de": "Hat Messung",
        "fr": "A une mesure"
      },
      "description": {
        "en": "A measurement of an item, For example, the inseam of pants, the wheel size of a bicycle, the gauge of a screw, or the carbon footprint measured for certification by an authority. Usually an exact measurement, but can also be a range of measurements for adjustable products, for example belts and ski bindings.",
        "pt": "Uma medida de um item. Por exemplo, a costura interna de calças, o tamanho da roda de uma bicicleta, o calibre de um parafuso ou a pegada de carbono medida para certificação por uma autoridade. Geralmente uma medida exata, mas também pode ser uma faixa de medidas para produtos ajustáveis, por exemplo, cintos e fixações de esqui.",
        "es": "Una medida de un artículo. Por ejemplo, la entrepierna de los pantalones, el tamaño de la rueda de una bicicleta, el calibre de un tornillo o la huella de carbono medida para la certificación por una autoridad. Usualmente una medida exacta, pero también puede ser un rango de medidas para productos ajustables, por ejemplo, cinturones y fijaciones de esquí.",
        "it": "Una misurazione di un articolo, ad esempio l'interno gamba dei pantaloni, la dimensione delle ruote di una bicicletta, il calibro di una vite o l'impronta di carbonio misurata per la certificazione da parte di un'autorità. Di solito una misurazione esatta, ma può anche essere un intervallo di misurazioni per prodotti regolabili, ad esempio cinture e attacchi da sci.",
        "de": "Eine Messung eines Artikels, z. B. die Schrittlänge einer Hose, die Radgröße eines Fahrrads, der Durchmesser einer Schraube oder der CO2-Fußabdruck, der zur Zertifizierung durch eine Behörde gemessen wurde. Normalerweise eine genaue Messung, kann aber auch ein Bereich von Messungen für verstellbare Produkte sein, z. B. Gürtel und Skibindungen.",
        "fr": "Une mesure d'un article, par exemple l'entrejambe d'un pantalon, la taille de roue d'un vélo, le calibre d'une vis ou l'empreinte carbone mesurée pour la certification par une autorité. Il s'agit généralement d'une mesure exacte, mais il peut aussi s'agir d'une gamme de mesures pour des produits ajustables, par exemple des ceintures et des fixations de ski."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "hasMerchantReturnPolicy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasMerchantReturnPolicy",
      "title": {
        "en": "Has Merchant Return Policy",
        "pt": "Tem Política de Devolução do Comerciante",
        "es": "Tiene política de devolución del comerciante",
        "it": "Ha politica di reso del commerciante",
        "de": "Hat Händler-Rückgaberecht",
        "fr": "A une politique de retour du commerçant"
      },
      "description": {
        "en": "Specifies a MerchantReturnPolicy that may be applicable.",
        "pt": "Especifica uma MerchantReturnPolicy que pode ser aplicável.",
        "es": "Especifica una MerchantReturnPolicy que puede ser aplicable.",
        "it": "Specifica una MerchantReturnPolicy che potrebbe essere applicabile.",
        "de": "Gibt eine MerchantReturnPolicy an, die anwendbar sein kann.",
        "fr": "Spécifie une MerchantReturnPolicy qui peut être applicable."
      },
      "pointer": {
        "target_entity": "MerchantReturnPolicy"
      }
    },
    "isAccessoryOrSparePartFor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "isAccessoryOrSparePartFor",
      "title": {
        "en": "Is Accessory Or Spare Part For",
        "pt": "É Acessório ou Peça Sobressalente para",
        "es": "Es Accesorio O Pieza De Repuesto Para",
        "it": "È Accessorio O Pezzo Di Ricambio Per",
        "de": "Ist Zubehör Oder Ersatzteil Für",
        "fr": "Est un Accessoire ou une Pièce Détachée Pour"
      },
      "description": {
        "en": "A pointer to another product (or multiple products) for which this product is an accessory or spare part.",
        "pt": "Um ponteiro para outro produto (ou vários produtos) para o qual este produto é um acessório ou peça sobressalente.",
        "es": "Un puntero a otro producto (o varios productos) para el cual este producto es un accesorio o pieza de repuesto.",
        "it": "Un puntatore a un altro prodotto (o più prodotti) per il quale questo prodotto è un accessorio o un pezzo di ricambio.",
        "de": "Ein Verweis auf ein anderes Produkt (oder mehrere Produkte), für das dieses Produkt ein Zubehör oder Ersatzteil ist.",
        "fr": "Un pointeur vers un autre produit (ou plusieurs produits) pour lequel ce produit est un accessoire ou une pièce de rechange."
      },
      "pointer": {
        "target_entity": "Product"
      }
    },
    "isConsumableFor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "isConsumableFor",
      "title": {
        "en": "Is Consumable For",
        "pt": "É Consumível para",
        "es": "Es Consumible Para",
        "it": "È Consumabile Per",
        "de": "Ist Verbrauchsmaterial Für",
        "fr": "Est Consommable Pour"
      },
      "description": {
        "en": "A pointer to another product (or multiple products) for which this product is a consumable.",
        "pt": "Um ponteiro para outro produto (ou vários produtos) para o qual este produto é um consumível.",
        "es": "Un puntero a otro producto (o varios productos) para el cual este producto es un consumible.",
        "it": "Un puntatore a un altro prodotto (o più prodotti) per il quale questo prodotto è un consumabile.",
        "de": "Ein Verweis auf ein anderes Produkt (oder mehrere Produkte), für das dieses Produkt ein Verbrauchsmaterial ist.",
        "fr": "Un pointeur vers un autre produit (ou plusieurs produits) pour lequel ce produit est un consommable."
      },
      "pointer": {
        "target_entity": "Product"
      }
    },
    "isRelatedTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "isRelatedTo",
      "title": {
        "en": "Is Related To",
        "pt": "Está Relacionado a",
        "es": "Está Relacionado Con",
        "it": "È Correlato A",
        "de": "Ist Verbunden Mit",
        "fr": "Est Lié À"
      },
      "description": {
        "en": "A pointer to another, somehow related product (or multiple products).",
        "pt": "Um apontador para outro produto (ou múltiplos produtos) de alguma forma relacionado.",
        "es": "Un puntero a otro producto (o múltiples productos) de alguna manera relacionado.",
        "it": "Un puntatore a un altro prodotto (o più prodotti) in qualche modo correlato.",
        "de": "Ein Verweis auf ein anderes, irgendwie damit verbundenes Produkt (oder mehrere Produkte).",
        "fr": "Un pointeur vers un autre produit (ou plusieurs produits) d'une certaine manière lié."
      },
      "pointer": {
        "target_entity": [
          "Service",
          "Product"
        ]
      }
    },
    "isSimilarTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "isSimilarTo",
      "title": {
        "en": "Is Similar To",
        "pt": "É Similar a",
        "es": "Es Similar A",
        "it": "È Simile A",
        "de": "Ist Ähnlich Wie",
        "fr": "Est Similaire À"
      },
      "description": {
        "en": "A pointer to another, functionally similar product (or multiple products).",
        "pt": "Um apontador para outro produto (ou múltiplos produtos) funcionalmente semelhante.",
        "es": "Un puntero a otro producto (o múltiples productos) funcionalmente similar.",
        "it": "Un puntatore a un altro prodotto (o più prodotti) funzionalmente simile.",
        "de": "Ein Verweis auf ein anderes, funktional ähnliches Produkt (oder mehrere Produkte).",
        "fr": "Un pointeur vers un autre produit (ou plusieurs produits) fonctionnellement similaire."
      },
      "pointer": {
        "target_entity": [
          "Service",
          "Product"
        ]
      }
    },
    "itemCondition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "itemCondition",
      "title": {
        "en": "Item Condition",
        "pt": "Condição do Item",
        "es": "Condición del Artículo",
        "it": "Condizione dell'Articolo",
        "de": "Artikelzustand",
        "fr": "État de l'Article"
      },
      "description": {
        "en": "A predefined value from OfferItemCondition specifying the condition of the product or service, or the products or services included in the offer. Also used for product return policies to specify the condition of products accepted for returns.",
        "pt": "Um valor predefinido de OfferItemCondition especificando a condição do produto ou serviço, ou dos produtos ou serviços incluídos na oferta. Também usado para políticas de devolução de produtos para especificar a condição dos produtos aceitos para devoluções.",
        "es": "Un valor predefinido de OfferItemCondition que especifica la condición del producto o servicio, o de los productos o servicios incluidos en la oferta. También se utiliza para las políticas de devolución de productos para especificar la condición de los productos aceptados para devoluciones.",
        "it": "Un valore predefinito da OfferItemCondition che specifica la condizione del prodotto o servizio, o dei prodotti o servizi inclusi nell'offerta. Utilizzato anche per le politiche di reso dei prodotti per specificare la condizione dei prodotti accettati per i resi.",
        "de": "Ein vordefinierter Wert aus OfferItemCondition, der den Zustand des Produkts oder der Dienstleistung oder der in das Angebot einbezogenen Produkte oder Dienstleistungen angibt. Wird auch für Produktrückgaberichtlinien verwendet, um den Zustand der zur Rücksendung akzeptierten Produkte anzugeben.",
        "fr": "Une valeur prédéfinie de OfferItemCondition spécifiant l'état du produit ou service, ou des produits ou services inclus dans l'offre. Également utilisé pour les politiques de retour de produits afin de spécifier l'état des produits acceptés pour les retours."
      },
      "pointer": {
        "target_entity": "OfferItemCondition"
      }
    },
    "manufacturer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "manufacturer",
      "title": {
        "en": "Manufacturer",
        "pt": "Fabricante",
        "es": "Fabricante",
        "it": "Produttore",
        "de": "Hersteller",
        "fr": "Fabricant"
      },
      "description": {
        "en": "The manufacturer of the product.",
        "pt": "O fabricante do produto.",
        "es": "El fabricante del producto.",
        "it": "Il produttore del prodotto.",
        "de": "Der Hersteller des Produkts.",
        "fr": "Le fabricant du produit."
      },
      "pointer": {
        "target_entity": "Organization"
      }
    },
    "material": {
      "attribute_kind": [
        "pointer",
        "url",
        "text"
      ],
      "name": "material",
      "title": {
        "en": "Material",
        "pt": "Material",
        "es": "Material",
        "it": "Materiale",
        "de": "Material",
        "fr": "Matériau"
      },
      "description": {
        "en": "A material that something is made from, e.g. leather, wool, cotton, paper.",
        "pt": "Um material do qual algo é feito, por exemplo, couro, lã, algodão, papel.",
        "es": "Un material del que está hecho algo, por ejemplo, cuero, lana, algodón, papel.",
        "it": "Un materiale di cui qualcosa è fatto, ad esempio pelle, lana, cotone, carta.",
        "de": "Ein Material, aus dem etwas hergestellt ist, z.B. Leder, Wolle, Baumwolle, Papier.",
        "fr": "Un matériau dont est fait quelque chose, par exemple, le cuir, la laine, le coton, le papier."
      },
      "pointer": {
        "target_entity": "Product"
      }
    },
    "model": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "model",
      "title": {
        "en": "Model",
        "pt": "Modelo",
        "es": "Modelo",
        "it": "Modello",
        "de": "Modell",
        "fr": "Modèle"
      },
      "description": {
        "en": "The model of the product. Use with the URL of a ProductModel or a textual representation of the model identifier. The URL of the ProductModel can be from an external source. It is recommended to additionally provide strong product identifiers via the gtin8/gtin13/gtin14 and mpn properties.",
        "pt": "O modelo do produto. Use com o URL de um ProductModel ou uma representação textual do identificador do modelo. O URL do ProductModel pode ser de uma fonte externa. Recomenda-se fornecer adicionalmente identificadores de produto fortes através das propriedades gtin8/gtin13/gtin14 e mpn.",
        "es": "El modelo del producto. Úselo con la URL de un ProductModel o una representación textual del identificador del modelo. La URL del ProductModel puede ser de una fuente externa. Se recomienda proporcionar adicionalmente identificadores de producto robustos a través de las propiedades gtin8/gtin13/gtin14 y mpn.",
        "it": "Il modello del prodotto. Utilizzare con l'URL di un ProductModel o una rappresentazione testuale dell'identificatore del modello. L'URL del ProductModel può provenire da una fonte esterna. Si consiglia di fornire inoltre robusti identificatori di prodotto tramite le proprietà gtin8/gtin13/gtin14 e mpn.",
        "de": "Das Modell des Produkts. Verwenden Sie die URL eines ProductModel oder eine textuelle Darstellung des Modellidentifikators. Die URL des ProductModel kann von einer externen Quelle stammen. Es wird empfohlen, zusätzlich starke Produktidentifikatoren über die Eigenschaften gtin8/gtin13/gtin14 und mpn anzugeben.",
        "fr": "Le modèle du produit. À utiliser avec l'URL d'un ProductModel ou une représentation textuelle de l'identifiant du modèle. L'URL du ProductModel peut provenir d'une source externe. Il est recommandé de fournir en outre des identifiants de produit solides via les propriétés gtin8/gtin13/gtin14 et mpn."
      },
      "pointer": {
        "target_entity": "ProductModel"
      }
    },
    "negativeNotes": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "negativeNotes",
      "title": {
        "en": "Negative Notes",
        "pt": "Observações Negativas",
        "es": "Notas Negativas",
        "it": "Note Negative",
        "de": "Negative Anmerkungen",
        "fr": "Notes négatives"
      },
      "description": {
        "en": "Provides negative considerations regarding something, most typically in pro/con lists for reviews (alongside positiveNotes). For symmetry In the case of a Review, the property describes the itemReviewed from the perspective of the review; in the case of a Product, the product itself is being described. Since product descriptions tend to emphasise positive claims, it may be relatively unusual to find negativeNotes used in this way. Nevertheless for the sake of symmetry, negativeNotes can be used on Product. The property values can be expressed either as unstructured text (repeated as necessary), or if ordered, as a list (in which case the most negative is at the beginning of the list).",
        "pt": "Fornece considerações negativas sobre algo, geralmente em listas de prós/contras para avaliações (juntamente com positiveNotes). Por simetria No caso de uma Revisão, a propriedade descreve o itemReviewed da perspectiva da revisão; no caso de um Produto, o produto em si está sendo descrito. Como as descrições de produtos tendem a enfatizar reivindicações positivas, pode ser relativamente incomum encontrar negativeNotes usado dessa forma. No entanto, por uma questão de simetria, negativeNotes pode ser usado em Produto. Os valores da propriedade podem ser expressos como texto não estruturado (repetido conforme necessário), ou se ordenados, como uma lista (caso em que o mais negativo está no início da lista).",
        "es": "Proporciona consideraciones negativas sobre algo, más comúnmente en listas de pros/contras para revisiones (junto con positiveNotes). Por simetría En el caso de una Revisión, la propiedad describe el itemReviewed desde la perspectiva de la revisión; en el caso de un Producto, el producto en sí está siendo descrito. Como las descripciones de productos tienden a enfatizar afirmaciones positivas, puede ser relativamente inusual encontrar negativeNotes utilizado de esta manera. Sin embargo, por razones de simetría, negativeNotes puede usarse en Producto. Los valores de la propiedad pueden expresarse como texto no estructurado (repetido según sea necesario), o si están ordenados, como una lista (en cuyo caso el más negativo está al principio de la lista).",
        "it": "Fornisce considerazioni negative riguardo a qualcosa, più tipicamente in elenchi pro/contro per le recensioni (insieme a positiveNotes). Per simmetria Nel caso di una Recensione, la proprietà descrive l'itemReviewed dal punto di vista della recensione; nel caso di un Prodotto, il prodotto stesso viene descritto. Poiché le descrizioni dei prodotti tendono a enfatizzare le affermazioni positive, potrebbe essere relativamente insolito trovare negativeNotes utilizzate in questo modo. Tuttavia, per motivi di simmetria, negativeNotes può essere utilizzata sul Prodotto. I valori della proprietà possono essere espressi come testo non strutturato (ripetuto se necessario), o se ordinati, come un elenco (nel qual caso il più negativo è all'inizio dell'elenco).",
        "de": "Bietet negative Überlegungen zu etwas, meistens in Pro-/Kontra-Listen für Bewertungen (neben positiveNotes). Aus Symmetriegründen beschreibt die Eigenschaft im Falle einer Bewertung den rezensierten Artikel aus der Perspektive der Bewertung; im Falle eines Produkts wird das Produkt selbst beschrieben. Da Produktbeschreibungen dazu neigen, positive Behauptungen hervorzuheben, kann es relativ ungewöhnlich sein, negativeNotes auf diese Weise zu finden. Trotzdem können aus Symmetriegründen negativeNotes auf Produkten verwendet werden. Die Eigenschaftswerte können entweder als unstrukturierter Text (bei Bedarf wiederholt) oder, falls geordnet, als Liste ausgedrückt werden (wobei der negativste am Anfang der Liste steht).",
        "fr": "Fournit des considérations négatives sur quelque chose, le plus souvent dans des listes de pros/cons pour les avis (avec positiveNotes). Par symétrie Dans le cas d'un avis, la propriété décrit l'itemReviewed du point de vue de l'avis ; dans le cas d'un produit, le produit lui-même est décrit. Étant donné que les descriptions de produits ont tendance à mettre l'accent sur les affirmations positives, il peut être relativement inhabituel de trouver negativeNotes utilisé de cette manière. Néanmoins, par souci de symétrie, negativeNotes peut être utilisé sur un produit. Les valeurs de la propriété peuvent être exprimées sous forme de texte non structuré (répété si nécessaire), ou si ordonnées, sous forme de liste (auquel cas le plus négatif est au début de la liste)."
      },
      "pointer": {
        "target_entity": [
          "ItemList",
          "ListItem",
          "WebContent"
        ]
      }
    },
    "pattern": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "pattern",
      "title": {
        "en": "Pattern",
        "pt": "Padrão",
        "es": "Patrón",
        "it": "Pattern",
        "de": "Muster",
        "fr": "Motif"
      },
      "description": {
        "en": "A pattern that something has, for example 'polka dot', 'striped', 'Canadian flag'. Values are typically expressed as text, although links to controlled value schemes are also supported.",
        "pt": "Um padrão que algo tem, por exemplo 'bolinhas', 'listrado', 'bandeira canadense'. Os valores são tipicamente expressos como texto, embora links para esquemas de valores controlados também sejam suportados.",
        "es": "Un patrón que algo tiene, por ejemplo 'lunares', 'rayado', 'bandera canadiense'. Los valores se expresan típicamente como texto, aunque también se admiten enlaces a esquemas de valores controlados.",
        "it": "Un pattern che qualcosa ha, ad esempio 'a pois', 'rigato', 'bandiera canadese'. I valori sono tipicamente espressi come testo, sebbene siano supportati anche i link a schemi di valori controllati.",
        "de": "Ein Muster, das etwas hat, z.B. 'gepunktet', 'gestreift', 'kanadische Flagge'. Werte werden typischerweise als Text ausgedrückt, obwohl auch Links zu kontrollierten Werteschemata unterstützt werden.",
        "fr": "Un motif qu'un objet possède, par exemple « à pois », « rayé », « drapeau canadien ». Les valeurs sont généralement exprimées sous forme de texte, bien que les liens vers des schémas de valeurs contrôlées soient également pris en charge."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "positiveNotes": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "positiveNotes",
      "title": {
        "en": "Positive Notes",
        "pt": "Observações Positivas",
        "es": "Notas Positivas",
        "it": "Note Positive",
        "de": "Positive Anmerkungen",
        "fr": "Notes positives"
      },
      "description": {
        "en": "Provides positive considerations regarding something, for example product highlights or (alongside negativeNotes) pro/con lists for reviews. In the case of a Review, the property describes the itemReviewed from the perspective of the review; in the case of a Product, the product itself is being described. The property values can be expressed either as unstructured text (repeated as necessary), or if ordered, as a list (in which case the most positive is at the beginning of the list).",
        "pt": "Fornece considerações positivas sobre algo, por exemplo, destaques do produto ou (juntamente com negativeNotes) listas de prós/contras para avaliações. No caso de uma Avaliação, a propriedade descreve o itemReviewed da perspectiva da avaliação; no caso de um Produto, o produto em si está sendo descrito. Os valores da propriedade podem ser expressos como texto não estruturado (repetido conforme necessário), ou se ordenados, como uma lista (caso em que o mais positivo está no início da lista).",
        "es": "Proporciona consideraciones positivas sobre algo, por ejemplo, aspectos destacados del producto o (junto con negativeNotes) listas de pros/contras para revisiones. En el caso de una Revisión, la propiedad describe el itemReviewed desde la perspectiva de la revisión; en el caso de un Producto, el producto en sí está siendo descrito. Los valores de la propiedad pueden expresarse como texto no estructurado (repetido según sea necesario), o si están ordenados, como una lista (en cuyo caso el más positivo está al principio de la lista).",
        "it": "Fornisce considerazioni positive riguardo a qualcosa, ad esempio punti salienti del prodotto o (insieme a negativeNotes) liste pro/contro per le recensioni. Nel caso di una Recensione, la proprietà descrive l'itemReviewed dal punto di vista della recensione; nel caso di un Prodotto, il prodotto stesso viene descritto. I valori della proprietà possono essere espressi come testo non strutturato (ripetuto se necessario), o se ordinati, come un elenco (nel qual caso il più positivo è all'inizio dell'elenco).",
        "de": "Bietet positive Überlegungen zu etwas, zum Beispiel Produkthighlights oder (zusammen mit negativeNotes) Pro-/Kontra-Listen für Bewertungen. Im Falle einer Rezension beschreibt die Eigenschaft den rezensierten Artikel aus der Perspektive der Rezension; im Falle eines Produkts wird das Produkt selbst beschrieben. Die Eigenschaftswerte können entweder als unstrukturierter Text (bei Bedarf wiederholt) oder, falls geordnet, als Liste ausgedrückt werden (wobei der positivste am Anfang der Liste steht).",
        "fr": "Fournit des considérations positives sur quelque chose, par exemple les points forts d'un produit ou (avec negativeNotes) des listes de pros/cons pour les avis. Dans le cas d'un avis, la propriété décrit l'itemReviewed du point de vue de l'avis ; dans le cas d'un produit, le produit lui-même est décrit. Les valeurs de la propriété peuvent être exprimées sous forme de texte non structuré (répété si nécessaire), ou si ordonnées, sous forme de liste (auquel cas le plus positif est au début de la liste)."
      },
      "pointer": {
        "target_entity": [
          "ListItem",
          "WebContent",
          "ItemList"
        ]
      }
    },
    "review": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "review",
      "title": {
        "en": "Review",
        "pt": "Revisão",
        "es": "Reseña",
        "it": "Recensione",
        "de": "Rezension",
        "fr": "Avis"
      },
      "description": {
        "en": "A review of the item.",
        "pt": "Uma revisão do item.",
        "es": "Una reseña del artículo.",
        "it": "Una recensione dell'articolo.",
        "de": "Eine Rezension des Artikels.",
        "fr": "Un avis sur l'article."
      },
      "pointer": {
        "target_entity": "Review"
      }
    },
    "size": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "size",
      "title": {
        "en": "Size",
        "pt": "Tamanho",
        "es": "Tamaño",
        "it": "Dimensione",
        "de": "Größe",
        "fr": "Taille"
      },
      "description": {
        "en": "A standardized size of a product or creative work, specified either through a simple textual string (for example 'XL', '32Wx34L'), a QuantitativeValue with a unitCode, or a comprehensive and structured SizeSpecification; in other cases, the width, height, depth and weight properties may be more applicable.",
        "pt": "Um tamanho padronizado de um produto ou obra criativa, especificado através de uma simples string textual (por exemplo, 'XL', '32Wx34L'), um QuantitativeValue com um unitCode, ou uma SizeSpecification abrangente e estruturada; em outros casos, as propriedades de largura, altura, profundidade e peso podem ser mais aplicáveis.",
        "es": "Un tamaño estandarizado de un producto u obra creativa, especificado a través de una simple cadena de texto (por ejemplo, 'XL', '32Wx34L'), un QuantitativeValue con un unitCode, o un SizeSpecification completo y estructurado; en otros casos, las propiedades de ancho, alto, profundidad y peso pueden ser más aplicables.",
        "it": "Una dimensione standardizzata di un prodotto o di un'opera creativa, specificata tramite una semplice stringa testuale (ad esempio 'XL', '32Wx34L'), un QuantitativeValue con un unitCode o una SizeSpecification completa e strutturata; in altri casi, le proprietà di larghezza, altezza, profondità e peso possono essere più applicabili.",
        "de": "Eine standardisierte Größe eines Produkts oder kreativen Werks, spezifiziert entweder durch eine einfache Textzeichenfolge (z.B. 'XL', '32Wx34L'), einen QuantitativeValue mit einem unitCode oder eine umfassende und strukturierte SizeSpecification; in anderen Fällen können die Eigenschaften Breite, Höhe, Tiefe und Gewicht anwendbarer sein.",
        "fr": "Une taille standardisée d'un produit ou d'une œuvre créative, spécifiée soit par une simple chaîne de texte (par exemple 'XL', '32Wx34L'), une QuantitativeValue avec un unitCode, ou une SizeSpecification complète et structurée ; dans d'autres cas, les propriétés de largeur, hauteur, profondeur et poids peuvent être plus applicables."
      },
      "pointer": {
        "target_entity": [
          "QuantitativeValue",
          "DefinedTerm",
          "SizeSpecification"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INDIVIDUAL_PRODUCT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "IndividualProduct",
  "title": {
    "en": "Individual Product",
    "pt": "Produto Individual",
    "es": "Producto Individual",
    "it": "Prodotto Individuale",
    "de": "Einzelnes Produkt",
    "fr": "Produit Individuel"
  },
  "description": {
    "pt": "Um produto individual e único, identificável por um número de série ou identificador próprio."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "serialNumber": {
      "attribute_kind": [
        "text"
      ],
      "name": "serialNumber",
      "title": {
        "en": "Serial Number",
        "pt": "Número de Série",
        "es": "Número de Serie",
        "it": "Numero di Serie",
        "de": "Seriennummer",
        "fr": "Numéro de Série"
      },
      "description": {
        "en": "The serial number or any alphanumeric identifier of a particular product. When attached to an offer, it is a shortcut for the serial number of the product included in the offer.",
        "pt": "O número de série ou qualquer identificador alfanumérico de um produto específico. Quando anexado a uma oferta, é um atalho para o número de série do produto incluído na oferta.",
        "es": "El número de serie o cualquier identificador alfanumérico de un producto en particular. Cuando se adjunta a una oferta, es un atajo para el número de serie del producto incluido en la oferta.",
        "it": "Il numero di serie o qualsiasi identificatore alfanumerico di un particolare prodotto. Se allegato a un'offerta, è una scorciatoia per il numero di serie del prodotto incluso nell'offerta.",
        "de": "Die Seriennummer oder jeder alphanumerische Bezeichner eines bestimmten Produkts. Wenn an ein Angebot angehängt, ist es eine Abkürzung für die Seriennummer des im Angebot enthaltenen Produkts.",
        "fr": "Le numéro de série ou tout identifiant alphanumérique d'un produit particulier. Lorsqu'il est lié à une offre, il s'agit d'un raccourci pour le numéro de série du produit inclus dans l'offre."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PRODUCT_GROUP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ProductGroup",
  "title": {
    "en": "Product Group",
    "pt": "Grupo de Produtos",
    "es": "Grupo de Productos",
    "it": "Gruppo di Prodotti",
    "de": "Produktgruppe",
    "fr": "Groupe de Produits"
  },
  "description": {
    "pt": "Grupo de produtos que representam variantes diferentes de um mesmo produto base, como cor ou tamanho."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "productGroupID": {
      "attribute_kind": [
        "text"
      ],
      "name": "productGroupID",
      "title": {
        "en": "Product Group I D",
        "pt": "ID do Grupo de Produtos",
        "es": "ID del Grupo de Productos",
        "it": "ID Gruppo Prodotto",
        "de": "Produktgruppen-ID",
        "fr": "ID du Groupe de Produits"
      },
      "description": {
        "en": "Indicates a textual identifier for a ProductGroup.",
        "pt": "Indica um identificador textual para um ProductGroup.",
        "es": "Indica un identificador textual para un ProductGroup.",
        "it": "Indica un identificatore testuale per un ProductGroup.",
        "de": "Gibt eine textliche Kennung für eine Produktgruppe an.",
        "fr": "Indique un identifiant textuel pour un ProductGroup."
      }
    },
    "hasVariant": {
      "attribute_kind": [
        "association"
      ],
      "name": "hasVariant",
      "title": {
        "en": "Has Variant",
        "pt": "Tem Variante",
        "es": "Tiene Variante",
        "it": "Ha Variante",
        "de": "Hat Variante",
        "fr": "A une Variante"
      },
      "description": {
        "en": "Indicates a Product that is a member of this ProductGroup (or ProductModel).",
        "pt": "Indica um Produto que é um membro deste ProductGroup (ou ProductModel).",
        "es": "Indica un Producto que es miembro de este ProductGroup (o ProductModel).",
        "it": "Indica un Prodotto che è un membro di questo ProductGroup (o ProductModel).",
        "de": "Gibt ein Produkt an, das Mitglied dieser Produktgruppe (oder dieses Produktmodells) ist.",
        "fr": "Indique un Produit qui est membre de ce ProductGroup (ou ProductModel)."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "isVariantOf"
          }
        ]
      }
    },
    "variesBy": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "variesBy",
      "title": {
        "en": "Varies By",
        "pt": "Varia por",
        "es": "Varía Por",
        "it": "Varia Per",
        "de": "Variiert Durch",
        "fr": "Varie Par"
      },
      "description": {
        "en": "Indicates the property or properties by which the variants in a ProductGroup vary, e.g. their size, color etc. Schema.org properties can be referenced by their short name e.g. \"color\"; terms defined elsewhere can be referenced with their URIs.",
        "pt": "Indica a propriedade ou propriedades pelas quais as variantes em um ProductGroup variam, por exemplo, seu tamanho, cor etc. As propriedades Schema.org podem ser referenciadas por seu nome curto, por exemplo, \"color\"; termos definidos em outro lugar podem ser referenciados com seus URIs.",
        "es": "Indica la propiedad o propiedades por las cuales las variantes de un ProductGroup varían, por ejemplo, su tamaño, color, etc. Las propiedades de Schema.org pueden referenciarse por su nombre corto, por ejemplo, \"color\"; los términos definidos en otros lugares pueden referenciarse con sus URI.",
        "it": "Indica la proprietà o le proprietà per le quali le varianti in un ProductGroup variano, ad esempio la loro dimensione, colore ecc. Le proprietà Schema.org possono essere referenziate dal loro nome breve, ad esempio \"color\"; i termini definiti altrove possono essere referenziati con i loro URI.",
        "de": "Gibt die Eigenschaft oder Eigenschaften an, nach denen die Varianten in einer Produktgruppe variieren, z.B. ihre Größe, Farbe usw. Schema.org-Eigenschaften können über ihren Kurznamen wie z.B. „color“ referenziert werden; an anderer Stelle definierte Begriffe können mit ihren URIs referenziert werden.",
        "fr": "Indique la propriété ou les propriétés par lesquelles les variantes d'un ProductGroup varient, par exemple leur taille, leur couleur, etc. Les propriétés Schema.org peuvent être référencées par leur nom court, par exemple \"color\" ; les termes définis ailleurs peuvent être référencés avec leurs URI."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PRODUCT_MODEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ProductModel",
  "title": {
    "en": "Product Model",
    "pt": "Modelo de Produto",
    "es": "Modelo de Producto",
    "it": "Modello di Prodotto",
    "de": "Produktmodell",
    "fr": "Modèle de Produit"
  },
  "description": {
    "pt": "Ficha técnica ou especificação de um modelo de produto que descreve características comuns a todas as suas unidades."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "isVariantOf": {
      "attribute_kind": [
        "pointer",
        "association"
      ],
      "name": "isVariantOf",
      "title": {
        "en": "Is Variant Of",
        "pt": "É Variante de",
        "es": "Es Variante De",
        "it": "È Variante Di",
        "de": "Ist Variante Von",
        "fr": "Est une Variante de"
      },
      "description": {
        "en": "Indicates the kind of product that this is a variant of. In the case of ProductModel, this is a pointer (from a ProductModel) to a base product from which this product is a variant. It is safe to infer that the variant inherits all product features from the base model, unless defined locally. This is not transitive. In the case of a ProductGroup, the group description also serves as a template, representing a set of Products that vary on explicitly defined, specific dimensions only (so it defines both a set of variants, as well as which values distinguish amongst those variants). When used with ProductGroup, this property can apply to any Product included in the group.",
        "pt": "Indica o tipo de produto do qual este é uma variante. No caso do ProductModel, este é um ponteiro (de um ProductModel) para um produto base do qual este produto é uma variante. É seguro inferir que a variante herda todas as características do produto do modelo base, a menos que definidas localmente. Isso não é transitivo. No caso de um ProductGroup, a descrição do grupo também serve como um modelo, representando um conjunto de produtos que variam apenas em dimensões explicitamente definidas e específicas (portanto, define tanto um conjunto de variantes quanto quais valores as distinguem). Quando usado com ProductGroup, esta propriedade pode ser aplicada a qualquer produto incluído no grupo.",
        "es": "Indica el tipo de producto del que este es una variante. En el caso de ProductModel, este es un puntero (desde un ProductModel) a un producto base del cual este producto es una variante. Es seguro inferir que la variante hereda todas las características del producto del modelo base, a menos que se definan localmente. Esto no es transitivo. En el caso de un ProductGroup, la descripción del grupo también sirve como una plantilla, representando un conjunto de productos que varían solo en dimensiones explícitamente definidas y específicas (por lo que define tanto un conjunto de variantes, como qué valores distinguen entre esas variantes). Cuando se usa con ProductGroup, esta propiedad puede aplicarse a cualquier producto incluido en el grupo.",
        "it": "Indica il tipo di prodotto di cui questo è una variante. Nel caso di ProductModel, questo è un puntatore (da un ProductModel) a un prodotto base da cui questo prodotto è una variante. È sicuro inferire che la variante eredita tutte le caratteristiche del prodotto dal modello base, a meno che non siano definite localmente. Questo non è transitivo. Nel caso di un ProductGroup, la descrizione del gruppo serve anche come modello, rappresentando un insieme di prodotti che variano solo su dimensioni esplicitamente definite e specifiche (quindi definisce sia un insieme di varianti, sia quali valori distinguono tra queste varianti). Se usato con ProductGroup, questa proprietà può essere applicata a qualsiasi prodotto incluso nel gruppo.",
        "de": "Gibt die Art des Produkts an, von dem dies eine Variante ist. Im Fall eines ProductModel ist dies ein Verweis (von einem ProductModel) auf ein Basisprodukt, von dem dieses Produkt eine Variante ist. Es ist sicher davon auszugehen, dass die Variante alle Produkteigenschaften des Basismodells erbt, sofern nicht lokal definiert. Dies ist nicht transitiv. Im Fall einer Produktgruppe dient die Gruppenbeschreibung auch als Vorlage, die eine Reihe von Produkten darstellt, die nur in explizit definierten, spezifischen Dimensionen variieren (sie definiert also sowohl eine Reihe von Varianten als auch welche Werte diese Varianten unterscheiden). Bei Verwendung mit ProductGroup kann diese Eigenschaft auf jedes in der Gruppe enthaltene Produkt angewendet werden.",
        "fr": "Indique le type de produit dont il s'agit d'une variante. Dans le cas d'un ProductModel, il s'agit d'un pointeur (depuis un ProductModel) vers un produit de base dont ce produit est une variante. Il est sûr d'inférer que la variante hérite de toutes les caractéristiques du produit du modèle de base, sauf si elles sont définies localement. Ce n'est pas transitif. Dans le cas d'un ProductGroup, la description du groupe sert également de modèle, représentant un ensemble de produits qui varient uniquement sur des dimensions spécifiquement et explicitement définies (elle définit donc à la fois un ensemble de variantes, et les valeurs qui distinguent ces variantes). Lorsqu'elle est utilisée avec un ProductGroup, cette propriété peut s'appliquer à tout produit inclus dans le groupe."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ProductGroup",
            "counterpart_association_att": "hasVariant"
          }
        ]
      },
      "pointer": {
        "target_entity": "ProductModel"
      }
    },
    "predecessorOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "predecessorOf",
      "title": {
        "en": "Predecessor Of",
        "pt": "Predecessor de",
        "es": "Predecesor De",
        "it": "Predecessore Di",
        "de": "Vorgänger Von",
        "fr": "Prédécesseur de"
      },
      "description": {
        "en": "A pointer from a previous, often discontinued variant of the product to its newer variant.",
        "pt": "Um ponteiro de uma variante anterior, muitas vezes descontinuada, do produto para sua variante mais nova.",
        "es": "Un puntero de una variante anterior, a menudo descontinuada, del producto a su variante más nueva.",
        "it": "Un puntatore da una variante precedente, spesso dismessa, del prodotto alla sua variante più recente.",
        "de": "Ein Verweis von einer früheren, oft eingestellten Variante des Produkts auf seine neuere Variante.",
        "fr": "Un pointeur d'une variante antérieure, souvent abandonnée, du produit vers sa nouvelle variante."
      },
      "pointer": {
        "target_entity": "ProductModel"
      }
    },
    "successorOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "successorOf",
      "title": {
        "en": "Successor Of",
        "pt": "Sucessor de",
        "es": "Sucesor De",
        "it": "Successore Di",
        "de": "Nachfolger Von",
        "fr": "Successeur de"
      },
      "description": {
        "en": "A pointer from a newer variant of a product to its previous, often discontinued predecessor.",
        "pt": "Um ponteiro de uma variante mais nova de um produto para seu predecessor anterior, muitas vezes descontinuado.",
        "es": "Un puntero de una variante más nueva de un producto a su predecesor anterior, a menudo descontinuado.",
        "it": "Un puntatore da una variante più recente di un prodotto al suo predecessore precedente, spesso dismesso.",
        "de": "Ein Verweis von einer neueren Variante eines Produkts auf seinen vorherigen, oft eingestellten Vorgänger.",
        "fr": "Un pointeur d'une nouvelle variante d'un produit vers son prédécesseur précédent, souvent abandonné."
      },
      "pointer": {
        "target_entity": "ProductModel"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SOME_PRODUCTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SomeProducts",
  "title": {
    "en": "Some Products",
    "pt": "Alguns Produtos",
    "es": "Algunos Productos",
    "it": "Alcuni Prodotti",
    "de": "Einige Produkte",
    "fr": "Certains Produits"
  },
  "description": {
    "pt": "Espaço reservado para múltiplas unidades ou instâncias semelhantes de um mesmo produto ou serviço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "inventoryLevel": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "inventoryLevel",
      "title": {
        "en": "Inventory Level",
        "pt": "Nível de Inventário",
        "es": "Nivel de Inventario",
        "it": "Livello di Inventario",
        "de": "Lagerbestand",
        "fr": "Niveau d'inventaire"
      },
      "description": {
        "en": "The current approximate inventory level for the item or items.",
        "pt": "O nível de inventário aproximado atual para o(s) item(ns).",
        "es": "El nivel de inventario aproximado actual para los artículos.",
        "it": "Il livello di inventario approssimativo attuale per l'articolo o gli articoli.",
        "de": "Der aktuelle ungefähre Lagerbestand für den/die Artikel.",
        "fr": "Le niveau de stock approximatif actuel pour le ou les articles."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VEHICLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Vehicle",
  "title": {
    "en": "Vehicle",
    "pt": "Veículo",
    "es": "Vehículo",
    "it": "Veicolo",
    "de": "Fahrzeug",
    "fr": "Véhicule"
  },
  "description": {
    "pt": "Dispositivo concebido para transportar pessoas ou mercadorias."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BusOrCoach",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Car",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Motorcycle",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MotorizedBicycle",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "callSign": {
      "attribute_kind": [
        "text"
      ],
      "name": "callSign",
      "title": {
        "en": "Call Sign",
        "pt": "Sinal de Chamada",
        "es": "Señal de Llamada",
        "it": "Segnale di Chiamata",
        "de": "Rufzeichen",
        "fr": "Indicatif d'Appel"
      },
      "description": {
        "en": "A callsign, as used in broadcasting and radio communications to identify people, radio and TV stations, or vehicles.",
        "pt": "Um sinal de chamada, como usado em transmissões e comunicações de rádio para identificar pessoas, estações de rádio e TV ou veículos.",
        "es": "Una señal de llamada, como se usa en transmisiones y comunicaciones de radio para identificar personas, estaciones de radio y TV, o vehículos.",
        "it": "Un segnale di chiamata, come usato nelle trasmissioni e comunicazioni radio per identificare persone, stazioni radio e TV o veicoli.",
        "de": "Ein Rufzeichen, wie es im Rundfunk und Funkverkehr zur Identifizierung von Personen, Radio- und Fernsehstationen oder Fahrzeugen verwendet wird.",
        "fr": "Un indicatif d'appel, tel qu'utilisé dans la radiodiffusion et les communications radio pour identifier des personnes, des stations de radio et de télévision ou des véhicules."
      }
    },
    "vehicleIdentificationNumber": {
      "attribute_kind": [
        "text"
      ],
      "name": "vehicleIdentificationNumber",
      "title": {
        "en": "Vehicle Identification Number",
        "pt": "Número de Identificação do Veículo",
        "es": "Número de Identificación del Vehículo",
        "it": "Numero di Identificazione del Veicolo",
        "de": "Fahrzeug-Identifizierungsnummer",
        "fr": "Numéro d'Identification du Véhicule"
      },
      "description": {
        "en": "The Vehicle Identification Number (VIN) is a unique serial number used by the automotive industry to identify individual motor vehicles.",
        "pt": "O Número de Identificação do Veículo (VIN) é um número de série exclusivo usado pela indústria automotiva para identificar veículos automotores individuais.",
        "es": "El Número de Identificación del Vehículo (VIN) es un número de serie único utilizado por la industria automotriz para identificar vehículos a motor individuales.",
        "it": "Il Numero di Identificazione del Veicolo (VIN) è un numero di serie univoco utilizzato dall'industria automobilistica per identificare i singoli veicoli a motore.",
        "de": "Die Fahrzeug-Identifizierungsnummer (VIN) ist eine eindeutige Seriennummer, die von der Automobilindustrie zur Identifizierung einzelner Kraftfahrzeuge verwendet wird.",
        "fr": "Le numéro d'identification du véhicule (VIN) est un numéro de série unique utilisé par l'industrie automobile pour identifier les véhicules automobiles individuels."
      }
    },
    "dateVehicleFirstRegistered": {
      "attribute_kind": [
        "date"
      ],
      "name": "dateVehicleFirstRegistered",
      "title": {
        "en": "Date Vehicle First Registered",
        "pt": "Data da Primeira Matrícula do Veículo",
        "es": "Fecha de la Primera Matriculación del Vehículo",
        "it": "Data di Prima Immatricolazione del Veicolo",
        "de": "Datum der Erstzulassung des Fahrzeugs",
        "fr": "Date de Première Immatriculation du Véhicule"
      },
      "description": {
        "en": "The date of the first registration of the vehicle with the respective public authorities.",
        "pt": "A data da primeira matrícula do veículo junto às respectivas autoridades públicas.",
        "es": "La fecha de la primera matriculación del vehículo ante las autoridades públicas correspondientes.",
        "it": "La data della prima immatricolazione del veicolo presso le rispettive autorità pubbliche.",
        "de": "Das Datum der Erstzulassung des Fahrzeugs bei den jeweiligen Behörden.",
        "fr": "La date de la première immatriculation du véhicule auprès des autorités publiques compétentes."
      }
    },
    "emissionsCO2": {
      "attribute_kind": [
        "number"
      ],
      "name": "emissionsCO2",
      "title": {
        "en": "Emissions C O2",
        "pt": "Emissões de CO2",
        "es": "Emisiones De CO2",
        "it": "Emissioni Di CO2",
        "de": "CO2-Emissionen",
        "fr": "Émissions De CO2"
      },
      "description": {
        "en": "The CO2 emissions in g/km. When used in combination with a QuantitativeValue, put \"g/km\" into the unitText property of that value, since there is no UN/CEFACT Common Code for \"g/km\".",
        "pt": "As emissões de CO2 em g/km. Quando usado em combinação com um QuantitativeValue, coloque \"g/km\" na propriedade unitText desse valor, já que não há um Código Comum UN/CEFACT para \"g/km\".",
        "es": "Las emisiones de CO2 en g/km. Cuando se usa en combinación con un QuantitativeValue, ponga \"g/km\" en la propiedad unitText de ese valor, ya que no hay un Código Común UN/CEFACT para \"g/km\".",
        "it": "Le emissioni di CO2 in g/km. Se utilizzato in combinazione con un QuantitativeValue, inserire \"g/km\" nella proprietà unitText di tale valore, poiché non esiste un codice comune UN/CEFACT per \"g/km\".",
        "de": "Die CO2-Emissionen in g/km. Bei Verwendung in Kombination mit einem QuantitativeValue geben Sie \"g/km\" in die unitText-Eigenschaft dieses Werts ein, da es keinen UN/CEFACT Common Code für \"g/km\" gibt.",
        "fr": "Les émissions de CO2 en g/km. Lorsqu'il est utilisé en combinaison avec un QuantitativeValue, insérez \"g/km\" dans la propriété unitText de cette valeur, car il n'existe pas de code commun UN/CEFACT pour \"g/km\"."
      }
    },
    "knownVehicleDamages": {
      "attribute_kind": [
        "text"
      ],
      "name": "knownVehicleDamages",
      "title": {
        "en": "Known Vehicle Damages",
        "pt": "Danos Conhecidos do Veículo",
        "es": "Daños Conocidos Del Vehículo",
        "it": "Danni Noti Del Veicolo",
        "de": "Bekannte Fahrzeugschäden",
        "fr": "Dommages Connus Du Véhicule"
      },
      "description": {
        "en": "A textual description of known damages, both repaired and unrepaired.",
        "pt": "Uma descrição textual dos danos conhecidos, tanto reparados quanto não reparados.",
        "es": "Una descripción textual de los daños conocidos, tanto reparados como sin reparar.",
        "it": "Una descrizione testuale dei danni noti, sia riparati che non riparati.",
        "de": "Eine Textbeschreibung bekannter Schäden, sowohl reparierte als auch unreparierte.",
        "fr": "Une description textuelle des dommages connus, réparés et non réparés."
      }
    },
    "modelDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "modelDate",
      "title": {
        "en": "Model Date",
        "pt": "Data do Modelo",
        "es": "Fecha del Modelo",
        "it": "Data Modello",
        "de": "Modelldatum",
        "fr": "Date du Modèle"
      },
      "description": {
        "en": "The release date of a vehicle model (often used to differentiate versions of the same make and model).",
        "pt": "A data de lançamento de um modelo de veículo (muitas vezes usada para diferenciar versões da mesma marca e modelo).",
        "es": "La fecha de lanzamiento de un modelo de vehículo (a menudo utilizada para diferenciar versiones de la misma marca y modelo).",
        "it": "La data di rilascio di un modello di veicolo (spesso usata per differenziare le versioni della stessa marca e modello).",
        "de": "Das Erscheinungsdatum eines Fahrzeugmodells (oft verwendet, um Versionen derselben Marke und desselben Modells zu unterscheiden).",
        "fr": "La date de sortie d'un modèle de véhicule (souvent utilisée pour différencier les versions de la même marque et du même modèle)."
      }
    },
    "numberOfAirbags": {
      "attribute_kind": [
        "number",
        "text"
      ],
      "name": "numberOfAirbags",
      "title": {
        "en": "Number Of Airbags",
        "pt": "Número de Airbags",
        "es": "Número de Airbags",
        "it": "Numero di Airbag",
        "de": "Anzahl der Airbags",
        "fr": "Nombre d'Airbags"
      },
      "description": {
        "en": "The number or type of airbags in the vehicle.",
        "pt": "O número ou tipo de airbags no veículo.",
        "es": "El número o tipo de airbags en el vehículo.",
        "it": "Il numero o il tipo di airbag nel veicolo.",
        "de": "Die Anzahl oder Art der Airbags im Fahrzeug.",
        "fr": "Le nombre ou le type d'airbags dans le véhicule."
      }
    },
    "productionDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "productionDate",
      "title": {
        "en": "Production Date",
        "pt": "Data de Produção",
        "es": "Fecha de Producción",
        "it": "Data di Produzione",
        "de": "Produktionsdatum",
        "fr": "Date de Production"
      },
      "description": {
        "en": "The date of production of the item, e.g. vehicle.",
        "pt": "A data de produção do item, por exemplo, veículo.",
        "es": "La fecha de producción del artículo, por ejemplo, vehículo.",
        "it": "La data di produzione dell'articolo, ad esempio veicolo.",
        "de": "Das Produktionsdatum des Artikels, z.B. Fahrzeug.",
        "fr": "La date de production de l'article, par exemple un véhicule."
      }
    },
    "purchaseDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "purchaseDate",
      "title": {
        "en": "Purchase Date",
        "pt": "Data de Compra",
        "es": "Fecha de Compra",
        "it": "Data di Acquisto",
        "de": "Kaufdatum",
        "fr": "Date d'Achat"
      },
      "description": {
        "en": "The date the item, e.g. vehicle, was purchased by the current owner.",
        "pt": "A data em que o item, por exemplo, veículo, foi comprado pelo proprietário atual.",
        "es": "La fecha en que el artículo, por ejemplo, vehículo, fue comprado por el propietario actual.",
        "it": "La data in cui l'articolo, ad esempio un veicolo, è stato acquistato dall'attuale proprietario.",
        "de": "Das Datum, an dem der Gegenstand, z.B. Fahrzeug, vom aktuellen Eigentümer gekauft wurde.",
        "fr": "La date à laquelle l'article, par exemple un véhicule, a été acheté par le propriétaire actuel."
      }
    },
    "vehicleConfiguration": {
      "attribute_kind": [
        "text"
      ],
      "name": "vehicleConfiguration",
      "title": {
        "en": "Vehicle Configuration",
        "pt": "Configuração do Veículo",
        "es": "Configuración del Vehículo",
        "it": "Configurazione del Veicolo",
        "de": "Fahrzeugkonfiguration",
        "fr": "Configuration du Véhicule"
      },
      "description": {
        "en": "A short text indicating the configuration of the vehicle, e.g. '5dr hatchback ST 2.5 MT 225 hp' or 'limited edition'.",
        "pt": "Um texto curto indicando a configuração do veículo, por exemplo, '5dr hatchback ST 2.5 MT 225 hp' ou 'edição limitada'.",
        "es": "Un texto corto que indica la configuración del vehículo, por ejemplo, 'hatchback de 5 puertas ST 2.5 MT 225 hp' o 'edición limitada'.",
        "it": "Un testo breve che indica la configurazione del veicolo, ad esempio '5dr hatchback ST 2.5 MT 225 hp' o 'edizione limitata'.",
        "de": "Ein kurzer Text, der die Konfiguration des Fahrzeugs angibt, z.B. '5-Türer Schrägheck ST 2.5 MT 225 PS' oder 'Sonderedition'.",
        "fr": "Un court texte indiquant la configuration du véhicule, par exemple 'berline 5 portes ST 2.5 MT 225 ch' ou 'édition limitée'."
      }
    },
    "vehicleInteriorColor": {
      "attribute_kind": [
        "text"
      ],
      "name": "vehicleInteriorColor",
      "title": {
        "en": "Vehicle Interior Color",
        "pt": "Cor Interior do Veículo",
        "es": "Color Interior del Vehículo",
        "it": "Colore Interno del Veicolo",
        "de": "Innenfarbe des Fahrzeugs",
        "fr": "Couleur Intérieure du Véhicule"
      },
      "description": {
        "en": "The color or color combination of the interior of the vehicle.",
        "pt": "A cor ou combinação de cores do interior do veículo.",
        "es": "El color o combinación de colores del interior del vehículo.",
        "it": "Il colore o la combinazione di colori dell'interno del veicolo.",
        "de": "Die Farbe oder Farbkombination des Fahrzeuginnenraums.",
        "fr": "La couleur ou la combinaison de couleurs de l'intérieur du véhicule."
      }
    },
    "vehicleInteriorType": {
      "attribute_kind": [
        "text"
      ],
      "name": "vehicleInteriorType",
      "title": {
        "en": "Vehicle Interior Type",
        "pt": "Tipo de Interior do Veículo",
        "es": "Tipo De Interior Del Vehículo",
        "it": "Tipo Di Interno Del Veicolo",
        "de": "Fahrzeuginnenausstattung",
        "fr": "Type D'intérieur Du Véhicule"
      },
      "description": {
        "en": "The type or material of the interior of the vehicle (e.g. synthetic fabric, leather, wood, etc.). While most interior types are characterized by the material used, an interior type can also be based on vehicle usage or target audience.",
        "pt": "O tipo ou material do interior do veículo (por exemplo, tecido sintético, couro, madeira, etc.). Embora a maioria dos tipos de interior seja caracterizada pelo material utilizado, um tipo de interior também pode ser baseado no uso do veículo ou no público-alvo.",
        "es": "El tipo o material del interior del vehículo (por ejemplo, tela sintética, cuero, madera, etc.). Si bien la mayoría de los tipos de interiores se caracterizan por el material utilizado, un tipo de interior también puede basarse en el uso del vehículo o en el público objetivo.",
        "it": "Il tipo o il materiale degli interni del veicolo (ad es. tessuto sintetico, pelle, legno, ecc.). Mentre la maggior parte dei tipi di interni è caratterizzata dal materiale utilizzato, un tipo di interno può anche essere basato sull'uso del veicolo o sul pubblico di destinazione.",
        "de": "Der Typ oder das Material des Fahrzeuginnenraums (z. B. Kunstfaser, Leder, Holz usw.). Während die meisten Innenausstattungen durch das verwendete Material gekennzeichnet sind, kann eine Innenausstattung auch auf der Fahrzeugnutzung oder der Zielgruppe basieren.",
        "fr": "Le type ou le matériau de l'intérieur du véhicule (par exemple, tissu synthétique, cuir, bois, etc.). Alors que la plupart des types d'intérieurs sont caractérisés par le matériau utilisé, un type d'intérieur peut également être basé sur l'utilisation du véhicule ou le public cible."
      }
    },
    "vehicleModelDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "vehicleModelDate",
      "title": {
        "en": "Vehicle Model Date",
        "pt": "Data do Modelo do Veículo",
        "es": "Fecha del Modelo del Vehículo",
        "it": "Data Modello Veicolo",
        "de": "Fahrzeugmodelldatum",
        "fr": "Date du Modèle de Véhicule"
      },
      "description": {
        "en": "The release date of a vehicle model (often used to differentiate versions of the same make and model).",
        "pt": "A data de lançamento de um modelo de veículo (frequentemente usada para diferenciar versões da mesma marca e modelo).",
        "es": "La fecha de lanzamiento de un modelo de vehículo (a menudo utilizada para diferenciar versiones de la misma marca y modelo).",
        "it": "La data di rilascio di un modello di veicolo (spesso utilizzata per differenziare le versioni della stessa marca e modello).",
        "de": "Das Erscheinungsdatum eines Fahrzeugmodells (oft verwendet, um Versionen derselben Marke und desselben Modells zu unterscheiden).",
        "fr": "La date de sortie d'un modèle de véhicule (souvent utilisée pour différencier les versions d'une même marque et d'un même modèle)."
      }
    },
    "cargoVolume": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "cargoVolume",
      "title": {
        "en": "Cargo Volume",
        "pt": "Volume de Carga",
        "es": "Volumen de Carga",
        "it": "Volume di Carico",
        "de": "Ladevolumen",
        "fr": "Volume de Chargement"
      },
      "description": {
        "en": "The available volume for cargo or luggage. For automobiles, this is usually the trunk volume. Typical unit code(s): LTR for liters, FTQ for cubic foot/feet Note: You can use minValue and maxValue to indicate ranges.",
        "pt": "O volume disponível para carga ou bagagem. Para automóveis, geralmente é o volume do porta-malas. Código(s) de unidade típicos: LTR para litros, FTQ para pés cúbicos Nota: Você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El volumen disponible para carga o equipaje. Para automóviles, este suele ser el volumen del maletero. Código(s) de unidad típicos: LTR para litros, FTQ para pies cúbicos Nota: Puede usar minValue y maxValue para indicar rangos.",
        "it": "Il volume disponibile per il carico o il bagaglio. Per le automobili, questo è solitamente il volume del bagagliaio. Codice/i di unità tipici: LTR per litri, FTQ per piedi cubi Nota: È possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das verfügbare Volumen für Ladung oder Gepäck. Bei Automobilen ist dies in der Regel das Kofferraumvolumen. Typische Einheitenkürzel: LTR für Liter, FTQ für Kubikfuß Hinweis: Sie können minValue und maxValue verwenden, um Bereiche anzugeben.",
        "fr": "Le volume disponible pour le chargement ou les bagages. Pour les automobiles, il s'agit généralement du volume du coffre. Code(s) d'unité(s) typique(s) : LTR pour les litres, FTQ pour les pieds cubes Remarque : Vous pouvez utiliser minValue et maxValue pour indiquer des plages."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "fuelCapacity": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fuelCapacity",
      "title": {
        "en": "Fuel Capacity",
        "pt": "Capacidade do Tanque de Combustível",
        "es": "Capacidad del Tanque de Combustible",
        "it": "Capacità Serbatoio Carburante",
        "de": "Tankkapazität",
        "fr": "Capacité du Réservoir de Carburant"
      },
      "description": {
        "en": "The capacity of the fuel tank or in the case of electric cars, the battery. If there are multiple components for storage, this should indicate the total of all storage of the same type. Typical unit code(s): LTR for liters, GLL of US gallons, GLI for UK / imperial gallons, AMH for ampere-hours (for electrical vehicles).",
        "pt": "A capacidade do tanque de combustível ou, no caso de carros elétricos, da bateria. Se houver vários componentes para armazenamento, isso deve indicar o total de todo o armazenamento do mesmo tipo. Código(s) de unidade típicos: LTR para litros, GLL para galões dos EUA, GLI para galões do Reino Unido / imperiais, AMH para ampères-hora (para veículos elétricos).",
        "es": "La capacidad del tanque de combustible o, en el caso de los coches eléctricos, de la batería. Si hay varios componentes de almacenamiento, esto debe indicar el total de todo el almacenamiento del mismo tipo. Código(s) de unidad típicos: LTR para litros, GLL para galones estadounidenses, GLI para galones del Reino Unido/imperiales, AMH para amperios-hora (para vehículos eléctricos).",
        "it": "La capacità del serbatoio del carburante o, nel caso di auto elettriche, della batteria. Se ci sono più componenti per l'immagazzinamento, questo dovrebbe indicare il totale di tutto l'immagazzinamento dello stesso tipo. Codice/i di unità tipici: LTR per litri, GLL per galloni USA, GLI per galloni UK/imperiali, AMH per ampere-ora (per veicoli elettrici).",
        "de": "Die Kapazität des Kraftstofftanks oder im Falle von Elektroautos der Batterie. Falls es mehrere Speichereinheiten gibt, sollte dies die Gesamtmenge aller Speicher des gleichen Typs angeben. Typische Einheitenkürzel: LTR für Liter, GLL für US-Gallonen, GLI für UK / imperiale Gallonen, AMH für Ampere-Stunden (für Elektrofahrzeuge).",
        "fr": "La capacité du réservoir de carburant ou, dans le cas des voitures électriques, de la batterie. S'il existe plusieurs composants de stockage, cela doit indiquer le total de tout le stockage du même type. Code(s) d'unité(s) typique(s) : LTR pour les litres, GLL pour les gallons américains, GLI pour les gallons britanniques/impériaux, AMH pour les ampères-heures (pour les véhicules électriques)."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "fuelConsumption": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fuelConsumption",
      "title": {
        "en": "Fuel Consumption",
        "pt": "Consumo de Combustível",
        "es": "Consumo de Combustible",
        "it": "Consumo di Carburante",
        "de": "Kraftstoffverbrauch",
        "fr": "Consommation de Carburant"
      },
      "description": {
        "en": "The amount of fuel consumed for traveling a particular distance or temporal duration with the given vehicle (e.g. liters per 100 km). * Note 1: There are unfortunately no standard unit codes for liters per 100 km. Use unitText to indicate the unit of measurement, e.g. L/100 km. * Note 2: There are two ways of indicating the fuel consumption, fuelConsumption (e.g. 8 liters per 100 km) and fuelEfficiency (e.g. 30 miles per gallon). They are reciprocal. * Note 3: Often, the absolute value is useful only when related to driving speed (\"at 80 km/h\") or usage pattern (\"city traffic\"). You can use valueReference to link the value for the fuel consumption to another value.",
        "pt": "A quantidade de combustível consumida para percorrer uma determinada distância ou duração temporal com o veículo dado (por exemplo, litros por 100 km). * Nota 1: Infelizmente, não existem códigos de unidade padrão para litros por 100 km. Use unitText para indicar a unidade de medida, por exemplo, L/100 km. * Nota 2: Existem duas maneiras de indicar o consumo de combustível, fuelConsumption (por exemplo, 8 litros por 100 km) e fuelEfficiency (por exemplo, 30 milhas por galão). Elas são recíprocas. * Nota 3: Muitas vezes, o valor absoluto é útil apenas quando relacionado à velocidade de condução (\"a 80 km/h\") ou padrão de uso (\"tráfego urbano\"). Você pode usar valueReference para vincular o valor do consumo de combustível a outro valor.",
        "es": "La cantidad de combustible consumida para recorrer una distancia determinada o duración temporal con el vehículo dado (por ejemplo, litros por 100 km). * Nota 1: Desafortunadamente, no existen códigos de unidad estándar para litros por 100 km. Use unitText para indicar la unidad de medida, por ejemplo, L/100 km. * Nota 2: Hay dos formas de indicar el consumo de combustible, fuelConsumption (por ejemplo, 8 litros por 100 km) y fuelEfficiency (por ejemplo, 30 millas por galón). Son recíprocas. * Nota 3: A menudo, el valor absoluto es útil solo cuando se relaciona con la velocidad de conducción (\"a 80 km/h\") o el patrón de uso (\"tráfico urbano\"). Puede usar valueReference para vincular el valor del consumo de combustible a otro valor.",
        "it": "La quantità di carburante consumata per percorrere una determinata distanza o durata temporale con il veicolo dato (ad esempio litri per 100 km). * Nota 1: Sfortunatamente, non esistono codici di unità standard per litri per 100 km. Utilizzare unitText per indicare l'unità di misura, ad esempio L/100 km. * Nota 2: Ci sono due modi per indicare il consumo di carburante: fuelConsumption (ad esempio 8 litri per 100 km) e fuelEfficiency (ad esempio 30 miglia per gallone). Sono reciproci. * Nota 3: Spesso, il valore assoluto è utile solo se correlato alla velocità di guida (\"a 80 km/h\") o al modello di utilizzo (\"traffico urbano\"). È possibile utilizzare valueReference per collegare il valore del consumo di carburante a un altro valore.",
        "de": "Die Menge des Kraftstoffs, die für eine bestimmte Strecke oder Zeitdauer mit dem angegebenen Fahrzeug verbraucht wird (z.B. Liter pro 100 km). * Hinweis 1: Es gibt leider keine Standard-Einheitenkürzel für Liter pro 100 km. Verwenden Sie unitText, um die Maßeinheit anzugeben, z.B. L/100 km. * Hinweis 2: Es gibt zwei Möglichkeiten, den Kraftstoffverbrauch anzugeben: fuelConsumption (z.B. 8 Liter pro 100 km) und fuelEfficiency (z.B. 30 Meilen pro Gallone). Sie sind reziprok. * Hinweis 3: Oft ist der absolute Wert nur nützlich, wenn er mit der Fahrgeschwindigkeit („bei 80 km/h“) oder dem Nutzungsmuster („Stadtverkehr“) in Verbindung gebracht wird. Sie können valueReference verwenden, um den Wert für den Kraftstoffverbrauch mit einem anderen Wert zu verknüpfen.",
        "fr": "La quantité de carburant consommée pour parcourir une distance ou une durée donnée avec le véhicule (par exemple, des litres pour 100 km). * Note 1 : Il n'existe malheureusement pas de codes d'unité standard pour les litres pour 100 km. Utilisez unitText pour indiquer l'unité de mesure, par exemple L/100 km. * Note 2 : Il existe deux façons d'indiquer la consommation de carburant, fuelConsumption (par exemple, 8 litres pour 100 km) et fuelEfficiency (par exemple, 30 miles par gallon). Elles sont réciproques. * Note 3 : Souvent, la valeur absolue n'est utile que lorsqu'elle est liée à la vitesse de conduite (\"à 80 km/h\") ou au type d'utilisation (\"trafic urbain\"). Vous pouvez utiliser valueReference pour lier la valeur de la consommation de carburant à une autre valeur."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "mileageFromOdometer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "mileageFromOdometer",
      "title": {
        "en": "Mileage From Odometer",
        "pt": "Quilometragem do Odômetro",
        "es": "Kilometraje Del Odómetro",
        "it": "Chilometraggio Dal Contachilometri",
        "de": "Kilometerstand Vom Kilometerzähler",
        "fr": "Kilométrage Du Compteur Kilométrique"
      },
      "description": {
        "en": "The total distance travelled by the particular vehicle since its initial production, as read from its odometer. Typical unit code(s): KMT for kilometers, SMI for statute miles.",
        "pt": "A distância total percorrida pelo veículo em particular desde sua produção inicial, conforme lido em seu odômetro. Código(s) de unidade típico(s): KMT para quilômetros, SMI para milhas estatutárias.",
        "es": "La distancia total recorrida por el vehículo en particular desde su producción inicial, leída desde su odómetro. Código(s) de unidad típico(s): KMT para kilómetros, SMI para millas terrestres.",
        "it": "La distanza totale percorsa dal particolare veicolo dalla sua produzione iniziale, così come letta dal suo contachilometri. Codici di unità tipici: KMT per chilometri, SMI per miglia statutarie.",
        "de": "Die Gesamtdistanz, die das jeweilige Fahrzeug seit seiner erstmaligen Produktion zurückgelegt hat, abgelesen von seinem Kilometerzähler. Typischer Einheiten-Code(s): KMT für Kilometer, SMI für Meilen (statute miles).",
        "fr": "La distance totale parcourue par le véhicule en question depuis sa production initiale, telle que lue sur son compteur kilométrique. Code(s) d'unité typique(s) : KMT pour kilomètres, SMI pour milles terrestres."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "km"
    },
    "numberOfAxles": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfAxles",
      "title": {
        "en": "Number Of Axles",
        "pt": "Número de Eixos",
        "es": "Número de Ejes",
        "it": "Numero di Assi",
        "de": "Anzahl der Achsen",
        "fr": "Nombre d'Essieux"
      },
      "description": {
        "en": "The number of axles. Typical unit code(s): C62.",
        "pt": "O número de eixos. Códigos de unidade típicos: C62.",
        "es": "El número de ejes. Códigos de unidad típicos: C62.",
        "it": "Il numero di assi. Codici unità tipici: C62.",
        "de": "Die Anzahl der Achsen. Typische Einheitenkürzel: C62.",
        "fr": "Le nombre d'essieux. Codes d'unité typiques : C62."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "numberOfDoors": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfDoors",
      "title": {
        "en": "Number Of Doors",
        "pt": "Número de Portas",
        "es": "Número De Puertas",
        "it": "Numero Di Porte",
        "de": "Anzahl Der Türen",
        "fr": "Nombre De Portes"
      },
      "description": {
        "en": "The number of doors. Typical unit code(s): C62.",
        "pt": "O número de portas. Código(s) de unidade típico(s): C62.",
        "es": "El número de puertas. Código(s) de unidad típico(s): C62.",
        "it": "Il numero di porte. Codici di unità tipici: C62.",
        "de": "Die Anzahl der Türen. Typischer Einheiten-Code(s): C62.",
        "fr": "Le nombre de portes. Code(s) d'unité typique(s) : C62."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "numberOfForwardGears": {
      "attribute_kind": [
        "number",
        "pointer"
      ],
      "name": "numberOfForwardGears",
      "title": {
        "en": "Number Of Forward Gears",
        "pt": "Número de Marchas à Frente",
        "es": "Número De Marchas Hacia Adelante",
        "it": "Numero Di Marce Avanti",
        "de": "Anzahl Der Vorwärtsgänge",
        "fr": "Nombre De Vitesses Avant"
      },
      "description": {
        "en": "The total number of forward gears available for the transmission system of the vehicle. Typical unit code(s): C62.",
        "pt": "O número total de marchas à frente disponíveis para o sistema de transmissão do veículo. Código(s) de unidade típico(s): C62.",
        "es": "El número total de marchas hacia adelante disponibles para el sistema de transmisión del vehículo. Código(s) de unidad típico(s): C62.",
        "it": "Il numero totale di marce avanti disponibili per il sistema di trasmissione del veicolo. Codici di unità tipici: C62.",
        "de": "Die Gesamtzahl der Vorwärtsgänge, die für das Getriebesystem des Fahrzeugs verfügbar sind. Typischer Einheiten-Code(s): C62.",
        "fr": "Le nombre total de vitesses avant disponibles pour le système de transmission du véhicule. Code(s) d'unité typique(s) : C62."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "numberOfPreviousOwners": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfPreviousOwners",
      "title": {
        "en": "Number Of Previous Owners",
        "pt": "Número de Proprietários Anteriores",
        "es": "Número de Anteriores Propietarios",
        "it": "Numero di Precedenti Proprietari",
        "de": "Anzahl der Vorbesitzer",
        "fr": "Nombre d'Anciens Propriétaires"
      },
      "description": {
        "en": "The number of owners of the vehicle, including the current one. Typical unit code(s): C62.",
        "pt": "O número de proprietários do veículo, incluindo o atual. Código(s) de unidade típicos: C62.",
        "es": "El número de propietarios del vehículo, incluyendo el actual. Código(s) de unidad típicos: C62.",
        "it": "Il numero di proprietari del veicolo, incluso l'attuale. Codice/i di unità tipici: C62.",
        "de": "Die Anzahl der Vorbesitzer des Fahrzeugs, einschließlich des aktuellen. Typische Einheitenkürzel: C62.",
        "fr": "Le nombre de propriétaires du véhicule, y compris l'actuel. Code(s) d'unité(s) typiques : C62."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "payload": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "payload",
      "title": {
        "en": "Payload",
        "pt": "Carga Útil",
        "es": "Carga Útil",
        "it": "Carico Utile",
        "de": "Nutzlast",
        "fr": "Charge Utile"
      },
      "description": {
        "en": "The permitted weight of passengers and cargo, EXCLUDING the weight of the empty vehicle. Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: Many databases specify the permitted TOTAL weight instead, which is the sum of weight and payload * Note 2: You can indicate additional information in the name of the QuantitativeValue node. * Note 3: You may also link to a QualitativeValue node that provides additional information using valueReference. * Note 4: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "O peso permitido de passageiros e carga, EXCLUINDO o peso do veículo vazio. Código(s) de unidade típico(s): KGM para quilograma, LBR para libra * Nota 1: Muitos bancos de dados especificam o peso TOTAL permitido, que é a soma do peso e da carga útil * Nota 2: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 3: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference. * Nota 4: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El peso permitido de pasajeros y carga, EXCLUYENDO el peso del vehículo vacío. Código(s) de unidad típico(s): KGM para kilogramo, LBR para libra * Nota 1: Muchas bases de datos especifican el peso TOTAL permitido, que es la suma del peso y la carga útil * Nota 2: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 3: También puede vincular a un nodo QualitativeValue que proporciona información adicional usando valueReference. * Nota 4: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il peso consentito di passeggeri e carico, ESCLUSO il peso del veicolo vuoto. Codici di unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: Molti database specificano invece il peso TOTALE consentito, che è la somma del peso e del carico utile * Nota 2: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 3: È inoltre possibile collegarsi a un nodo QualitativeValue che fornisce informazioni aggiuntive utilizzando valueReference. * Nota 4: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das zulässige Gewicht von Passagieren und Ladung, AUSSCHLIESSLICH des Gewichts des leeren Fahrzeugs. Typischem Einheiten-Code(s): KGM für Kilogramm, LBR für Pfund * Hinweis 1: Viele Datenbanken geben stattdessen das zulässige GESAMTgewicht an, das die Summe aus Gewicht und Nutzlast ist * Hinweis 2: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Hinweis 3: Sie können auch auf einen QualitativeValue-Knoten verweisen, der zusätzliche Informationen unter Verwendung von valueReference bereitstellt. * Hinweis 4: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "Le poids autorisé des passagers et du chargement, EXCLUANT le poids du véhicule vide. Code(s) d'unité typique(s) : KGM pour kilogramme, LBR pour livre * Note 1 : De nombreuses bases de données spécifient le poids TOTAL autorisé à la place, qui est la somme du poids et de la charge utile * Note 2 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 3 : Vous pouvez également lier à un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference. * Note 4 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des intervalles."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    },
    "seatingCapacity": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "seatingCapacity",
      "title": {
        "en": "Seating Capacity",
        "pt": "Capacidade de Lugares",
        "es": "Capacidad De Asientos",
        "it": "Capacità Posti A Sedere",
        "de": "Sitzplatzkapazität",
        "fr": "Capacité D'accueil"
      },
      "description": {
        "en": "The number of persons that can be seated (e.g. in a vehicle), both in terms of the physical space available, and in terms of limitations set by law. Typical unit code(s): C62 for persons.",
        "pt": "O número de pessoas que podem ser sentadas (por exemplo, em um veículo), tanto em termos de espaço físico disponível, quanto em termos de limitações definidas por lei. Código(s) de unidade típico(s): C62 para pessoas.",
        "es": "El número de personas que pueden sentarse (por ejemplo, en un vehículo), tanto en términos del espacio físico disponible como en términos de limitaciones establecidas por ley. Código(s) de unidad típico(s): C62 para personas.",
        "it": "Il numero di persone che possono essere sedute (ad es. in un veicolo), sia in termini di spazio fisico disponibile, sia in termini di limitazioni stabilite dalla legge. Codici di unità tipici: C62 per persone.",
        "de": "Die Anzahl der Personen, die (z. B. in einem Fahrzeug) sowohl hinsichtlich des verfügbaren physikalischen Raums als auch hinsichtlich der gesetzlich festgelegten Beschränkungen Platz finden. Typischer Einheiten-Code(s): C62 für Personen.",
        "fr": "Le nombre de personnes pouvant être assises (par exemple dans un véhicule), tant en termes d'espace physique disponible que de limitations légales. Code(s) d'unité typique(s) : C62 pour les personnes."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "weightTotal": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "weightTotal",
      "title": {
        "en": "Weight Total",
        "pt": "Peso Total",
        "es": "Peso Total",
        "it": "Peso Totale",
        "de": "Gesamtgewicht",
        "fr": "Poids Total"
      },
      "description": {
        "en": "The permitted total weight of the loaded vehicle, including passengers and cargo and the weight of the empty vehicle. Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: You can indicate additional information in the name of the QuantitativeValue node. * Note 2: You may also link to a QualitativeValue node that provides additional information using valueReference. * Note 3: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "O peso total permitido do veículo carregado, incluindo passageiros e carga e o peso do veículo vazio. Código(s) de unidade típico(s): KGM para quilograma, LBR para libra * Nota 1: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 2: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference. * Nota 3: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El peso total permitido del vehículo cargado, incluyendo pasajeros y carga y el peso del vehículo vacío. Código(s) de unidad típico(s): KGM para kilogramo, LBR para libra * Nota 1: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 2: También puede vincular a un nodo QualitativeValue que proporciona información adicional usando valueReference. * Nota 3: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il peso totale consentito del veicolo carico, inclusi passeggeri e carico e il peso del veicolo vuoto. Codici di unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 2: È inoltre possibile collegarsi a un nodo QualitativeValue che fornisce informazioni aggiuntive utilizzando valueReference. * Nota 3: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das zulässige Gesamtgewicht des beladenen Fahrzeugs, einschließlich Passagieren und Ladung sowie des Gewichts des leeren Fahrzeugs. Typischem Einheiten-Code(s): KGM für Kilogramm, LBR für Pfund * Hinweis 1: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Hinweis 2: Sie können auch auf einen QualitativeValue-Knoten verweisen, der zusätzliche Informationen unter Verwendung von valueReference bereitstellt. * Hinweis 3: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "Le poids total autorisé du véhicule chargé, y compris les passagers, le chargement et le poids du véhicule vide. Code(s) d'unité typique(s) : KGM pour kilogramme, LBR pour livre * Note 1 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 2 : Vous pouvez également lier à un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference. * Note 3 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des intervalles."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    },
    "wheelbase": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "wheelbase",
      "title": {
        "en": "Wheelbase",
        "pt": "Distância entre Eixos",
        "es": "Batalla",
        "it": "Passo",
        "de": "Radstand",
        "fr": "Empattement"
      },
      "description": {
        "en": "The distance between the centers of the front and rear wheels. Typical unit code(s): CMT for centimeters, MTR for meters, INH for inches, FOT for foot/feet.",
        "pt": "A distância entre os centros das rodas dianteiras e traseiras. Código(s) de unidade típicos: CMT para centímetros, MTR para metros, INH para polegadas, FOT para pés.",
        "es": "La distancia entre los centros de las ruedas delanteras y traseras. Código(s) de unidad típicos: CMT para centímetros, MTR para metros, INH para pulgadas, FOT para pies.",
        "it": "La distanza tra i centri delle ruote anteriori e posteriori. Codice/i di unità tipici: CMT per centimetri, MTR per metri, INH per pollici, FOT per piedi.",
        "de": "Der Abstand zwischen den Mittelpunkten der Vorder- und Hinterräder. Typische Einheitenkürzel: CMT für Zentimeter, MTR für Meter, INH für Zoll, FOT für Fuß.",
        "fr": "La distance entre les centres des roues avant et arrière. Code(s) d'unité(s) typiques : CMT pour les centimètres, MTR pour les mètres, INH pour les pouces, FOT pour les pieds."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "cm"
    },
    "accelerationTime": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "accelerationTime",
      "title": {
        "en": "Acceleration Time",
        "pt": "Tempo de Aceleração",
        "es": "Tiempo De Aceleración",
        "it": "Tempo Di Accelerazione",
        "de": "Beschleunigungszeit",
        "fr": "Temps D'accélération"
      },
      "description": {
        "en": "The time needed to accelerate the vehicle from a given start velocity to a given target velocity. Typical unit code(s): SEC for seconds * Note: There are unfortunately no standard unit codes for seconds/0..100 km/h or seconds/0..60 mph. Simply use \"SEC\" for seconds and indicate the velocities in the name of the QuantitativeValue, or use valueReference with a QuantitativeValue of 0..60 mph or 0..100 km/h to specify the reference speeds.",
        "pt": "O tempo necessário para acelerar o veículo de uma dada velocidade inicial para uma dada velocidade alvo. Código(s) de unidade típico(s): SEC para segundos * Nota: Infelizmente, não há códigos de unidade padrão para segundos/0..100 km/h ou segundos/0..60 mph. Basta usar \"SEC\" para segundos e indicar as velocidades no nome do QuantitativeValue, ou usar valueReference com um QuantitativeValue de 0..60 mph ou 0..100 km/h para especificar as velocidades de referência.",
        "es": "El tiempo necesario para acelerar el vehículo desde una velocidad inicial dada hasta una velocidad objetivo dada. Código(s) de unidad típico(s): SEC para segundos * Nota: Desafortunadamente, no existen códigos de unidad estándar para segundos/0..100 km/h o segundos/0..60 mph. Simplemente use \"SEC\" para segundos e indique las velocidades en el nombre del QuantitativeValue, o use valueReference con un QuantitativeValue de 0..60 mph o 0..100 km/h para especificar las velocidades de referencia.",
        "it": "Il tempo necessario per accelerare il veicolo da una data velocità iniziale a una data velocità target. Codici di unità tipici: SEC per secondi * Nota: Non esistono purtroppo codici di unità standard per secondi/0..100 km/h o secondi/0..60 mph. Utilizzare semplicemente \"SEC\" per i secondi e indicare le velocità nel nome del QuantitativeValue, oppure utilizzare valueReference con un QuantitativeValue di 0..60 mph o 0..100 km/h per specificare le velocità di riferimento.",
        "de": "Die Zeit, die benötigt wird, um das Fahrzeug von einer gegebenen Startgeschwindigkeit auf eine gegebene Zielgeschwindigkeit zu beschleunigen. Typischem Einheiten-Code(s): SEC für Sekunden * Hinweis: Es gibt leider keine Standard-Einheitencodes für Sekunden/0..100 km/h oder Sekunden/0..60 mph. Verwenden Sie einfach \"SEC\" für Sekunden und geben Sie die Geschwindigkeiten im Namen des QuantitativeValue an oder verwenden Sie valueReference mit einem QuantitativeValue von 0..60 mph oder 0..100 km/h, um die Referenzgeschwindigkeiten anzugeben.",
        "fr": "Le temps nécessaire pour accélérer le véhicule d'une vitesse de départ donnée à une vitesse cible donnée. Code(s) d'unité typique(s) : SEC pour secondes * Remarque : Il n'existe malheureusement pas de codes d'unité standard pour secondes/0..100 km/h ou secondes/0..60 mph. Utilisez simplement « SEC » pour les secondes et indiquez les vitesses dans le nom du QuantitativeValue, ou utilisez valueReference avec un QuantitativeValue de 0..60 mph ou 0..100 km/h pour spécifier les vitesses de référence."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "bodyType": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "bodyType",
      "title": {
        "en": "Body Type",
        "pt": "Tipo de Carroceria",
        "es": "Tipo de Carrocería",
        "it": "Tipo di Carrozzeria",
        "de": "Karosserietyp",
        "fr": "Type de Carrosserie"
      },
      "description": {
        "en": "Indicates the design and body style of the vehicle (e.g. station wagon, hatchback, etc.).",
        "pt": "Indica o design e estilo da carroceria do veículo (por exemplo, station wagon, hatchback, etc.).",
        "es": "Indica el diseño y estilo de la carrocería del vehículo (por ejemplo, station wagon, hatchback, etc.).",
        "it": "Indica il design e lo stile della carrozzeria del veicolo (ad esempio station wagon, hatchback, ecc.).",
        "de": "Gibt das Design und den Karosseriestil des Fahrzeugs an (z.B. Kombi, Fließheck usw.).",
        "fr": "Indique la conception et le style de carrosserie du véhicule (par exemple, break, hayon, etc.)."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      }
    },
    "driveWheelConfiguration": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "driveWheelConfiguration",
      "title": {
        "en": "Drive Wheel Configuration",
        "pt": "Configuração da Tração nas Rodas",
        "es": "Configuración de la Tracción en las Ruedas",
        "it": "Configurazione della Trazione",
        "de": "Antriebsradkonfiguration",
        "fr": "Configuration des Roues Motrices"
      },
      "description": {
        "en": "The drive wheel configuration, i.e. which roadwheels will receive torque from the vehicle's engine via the drivetrain.",
        "pt": "A configuração da tração nas rodas, ou seja, quais rodas receberão torque do motor do veículo através do trem de força.",
        "es": "La configuración de la tracción en las ruedas, es decir, qué ruedas recibirán el par del motor del vehículo a través de la transmisión.",
        "it": "La configurazione della trazione, ossia quali ruote riceveranno la coppia dal motore del veicolo tramite la trasmissione.",
        "de": "Die Antriebsradkonfiguration, d.h. welche Räder Drehmoment vom Motor des Fahrzeugs über den Antriebsstrang erhalten.",
        "fr": "La configuration des roues motrices, c'est-à-dire quelles roues recevront le couple du moteur du véhicule via la transmission."
      },
      "pointer": {
        "target_entity": "DriveWheelConfigurationValue"
      }
    },
    "fuelEfficiency": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fuelEfficiency",
      "title": {
        "en": "Fuel Efficiency",
        "pt": "Eficiência de Combustível",
        "es": "Eficiencia de Combustible",
        "it": "Efficienza del Carburante",
        "de": "Kraftstoffeffizienz",
        "fr": "Efficacité Énergétique"
      },
      "description": {
        "en": "The distance traveled per unit of fuel used; most commonly miles per gallon (mpg) or kilometers per liter (km/L). * Note 1: There are unfortunately no standard unit codes for miles per gallon or kilometers per liter. Use unitText to indicate the unit of measurement, e.g. mpg or km/L. * Note 2: There are two ways of indicating the fuel consumption, fuelConsumption (e.g. 8 liters per 100 km) and fuelEfficiency (e.g. 30 miles per gallon). They are reciprocal. * Note 3: Often, the absolute value is useful only when related to driving speed (\"at 80 km/h\") or usage pattern (\"city traffic\"). You can use valueReference to link the value for the fuel economy to another value.",
        "pt": "A distância percorrida por unidade de combustível utilizada; mais comummente milhas por galão (mpg) ou quilómetros por litro (km/L). * Nota 1: Infelizmente, não existem códigos de unidade padrão para milhas por galão ou quilómetros por litro. Use unitText para indicar a unidade de medida, por exemplo, mpg ou km/L. * Nota 2: Existem duas formas de indicar o consumo de combustível, fuelConsumption (por exemplo, 8 litros por 100 km) e fuelEfficiency (por exemplo, 30 milhas por galão). Elas são recíprocas. * Nota 3: Muitas vezes, o valor absoluto é útil apenas quando relacionado com a velocidade de condução (\"a 80 km/h\") ou padrão de utilização (\"tráfego urbano\"). Pode usar valueReference para ligar o valor da economia de combustível a outro valor.",
        "es": "La distancia recorrida por unidad de combustible utilizada; más comúnmente millas por galón (mpg) o kilómetros por litro (km/L). * Nota 1: Desafortunadamente, no existen códigos de unidad estándar para millas por galón o kilómetros por litro. Use unitText para indicar la unidad de medida, por ejemplo, mpg o km/L. * Nota 2: Hay dos formas de indicar el consumo de combustible, fuelConsumption (por ejemplo, 8 litros por 100 km) y fuelEfficiency (por ejemplo, 30 millas por galón). Son recíprocos. * Nota 3: A menudo, el valor absoluto es útil solo cuando se relaciona con la velocidad de conducción (\"a 80 km/h\") o el patrón de uso (\"tráfico urbano\"). Puede usar valueReference para vincular el valor de la economía de combustible a otro valor.",
        "it": "La distanza percorsa per unità di carburante utilizzata; più comunemente miglia per gallone (mpg) o chilometri per litro (km/L). * Nota 1: Purtroppo non esistono codici unità standard per miglia per gallone o chilometri per litro. Utilizzare unitText per indicare l'unità di misura, ad esempio mpg o km/L. * Nota 2: Esistono due modi per indicare il consumo di carburante, fuelConsumption (ad esempio 8 litri per 100 km) e fuelEfficiency (ad esempio 30 miglia per gallone). Sono reciproci. * Nota 3: Spesso, il valore assoluto è utile solo se correlato alla velocità di guida (\"a 80 km/h\") o al modello di utilizzo (\"traffico urbano\"). È possibile utilizzare valueReference per collegare il valore del consumo di carburante a un altro valore.",
        "de": "Die pro Kraftstoffeinheit zurückgelegte Strecke; am häufigsten Meilen pro Gallone (mpg) oder Kilometer pro Liter (km/L). * Anmerkung 1: Es gibt leider keine Standard-Einheitencodes für Meilen pro Gallone oder Kilometer pro Liter. Verwenden Sie unitText, um die Maßeinheit anzugeben, z. B. mpg oder km/L. * Anmerkung 2: Es gibt zwei Möglichkeiten, den Kraftstoffverbrauch anzugeben, fuelConsumption (z. B. 8 Liter pro 100 km) und fuelEfficiency (z. B. 30 Meilen pro Gallone). Sie sind reziprok. * Anmerkung 3: Oft ist der absolute Wert nur nützlich, wenn er mit der Fahrgeschwindigkeit („bei 80 km/h“) oder dem Nutzungsmuster („Stadtverkehr“) zusammenhängt. Sie können valueReference verwenden, um den Wert für den Kraftstoffverbrauch mit einem anderen Wert zu verknüpfen.",
        "fr": "La distance parcourue par unité de carburant utilisée ; le plus souvent en miles par gallon (mpg) ou kilomètres par litre (km/L). * Note 1 : Il n'existe malheureusement pas de codes d'unité standard pour les miles par gallon ou les kilomètres par litre. Utilisez unitText pour indiquer l'unité de mesure, par exemple mpg ou km/L. * Note 2 : Il existe deux façons d'indiquer la consommation de carburant, fuelConsumption (par exemple, 8 litres aux 100 km) et fuelEfficiency (par exemple, 30 miles par gallon). Elles sont réciproques. * Note 3 : Souvent, la valeur absolue n'est utile que lorsqu'elle est liée à la vitesse de conduite (\"à 80 km/h\") ou au type d'utilisation (\"trafic urbain\"). Vous pouvez utiliser valueReference pour lier la valeur de l'économie de carburant à une autre valeur."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "fuelType": {
      "attribute_kind": [
        "url",
        "text",
        "pointer"
      ],
      "name": "fuelType",
      "title": {
        "en": "Fuel Type",
        "pt": "Tipo do Combustível",
        "es": "Tipo de combustible",
        "it": "Tipo di carburante",
        "de": "Kraftstoffart",
        "fr": "Type de carburant"
      },
      "description": {
        "en": "The type of fuel suitable for the engine or engines of the vehicle. If the vehicle has only one engine, this property can be attached directly to the vehicle.",
        "pt": "O tipo de combustível adequado para o motor ou motores do veículo. Se o veículo tiver apenas um motor, esta propriedade pode ser anexada diretamente ao veículo.",
        "es": "El tipo de combustible adecuado para el motor o motores del vehículo. Si el vehículo tiene un solo motor, esta propiedad se puede adjuntar directamente al vehículo.",
        "it": "Il tipo di carburante adatto per il motore o i motori del veicolo. Se il veicolo ha un solo motore, questa proprietà può essere collegata direttamente al veicolo.",
        "de": "Die Art des Kraftstoffs, der für den Motor oder die Motoren des Fahrzeugs geeignet ist. Wenn das Fahrzeug nur einen Motor hat, kann diese Eigenschaft direkt an das Fahrzeug angehängt werden.",
        "fr": "Le type de carburant approprié pour le ou les moteurs du véhicule. Si le véhicule n'a qu'un seul moteur, cette propriété peut être directement associée au véhicule."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      }
    },
    "meetsEmissionStandard": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "meetsEmissionStandard",
      "title": {
        "en": "Meets Emission Standard",
        "pt": "Atende Padrão de Emissão",
        "es": "Cumple Estándar De Emisión",
        "it": "Soddisfa Lo Standard Di Emissione",
        "de": "Erfüllt Emissionsnorm",
        "fr": "Respecte La Norme D'émission"
      },
      "description": {
        "en": "Indicates that the vehicle meets the respective emission standard.",
        "pt": "Indica que o veículo atende ao respectivo padrão de emissão.",
        "es": "Indica que el vehículo cumple con el estándar de emisión correspondiente.",
        "it": "Indica che il veicolo soddisfa il rispettivo standard di emissione.",
        "de": "Gibt an, dass das Fahrzeug die entsprechende Emissionsnorm erfüllt.",
        "fr": "Indique que le véhicule respecte la norme d'émission correspondante."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      }
    },
    "speed": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "speed",
      "title": {
        "en": "Speed",
        "pt": "Velocidade",
        "es": "Velocidad",
        "it": "Velocità",
        "de": "Geschwindigkeit",
        "fr": "Vitesse"
      },
      "description": {
        "en": "The speed range of the vehicle. If the vehicle is powered by an engine, the upper limit of the speed range (indicated by maxValue) should be the maximum speed achievable under regular conditions. Typical unit code(s): KMH for km/h, HM for mile per hour (0.447 04 m/s), KNT for knot *Note 1: Use minValue and maxValue to indicate the range. Typically, the minimal value is zero. * Note 2: There are many different ways of measuring the speed range. You can link to information about how the given value has been determined using the valueReference property.",
        "pt": "A faixa de velocidade do veículo. Se o veículo for movido por um motor, o limite superior da faixa de velocidade (indicado por maxValue) deve ser a velocidade máxima atingível em condições normais. Código(s) de unidade típicos: KMH para km/h, HM para milha por hora (0,447 04 m/s), KNT para nó *Nota 1: Use minValue e maxValue para indicar o intervalo. Tipicamente, o valor mínimo é zero. * Nota 2: Existem muitas maneiras diferentes de medir a faixa de velocidade. Você pode vincular a informações sobre como o valor fornecido foi determinado usando a propriedade valueReference.",
        "es": "El rango de velocidad del vehículo. Si el vehículo es propulsado por un motor, el límite superior del rango de velocidad (indicado por maxValue) debe ser la velocidad máxima alcanzable en condiciones regulares. Código(s) de unidad típicos: KMH para km/h, HM para milla por hora (0,447 04 m/s), KNT para nudo *Nota 1: Use minValue y maxValue para indicar el rango. Típicamente, el valor mínimo es cero. * Nota 2: Hay muchas formas diferentes de medir el rango de velocidad. Puede enlazar a información sobre cómo se determinó el valor dado usando la propiedad valueReference.",
        "it": "La gamma di velocità del veicolo. Se il veicolo è alimentato da un motore, il limite superiore della gamma di velocità (indicato da maxValue) dovrebbe essere la velocità massima raggiungibile in condizioni normali. Codice/i di unità tipici: KMH per km/h, HM per miglio all'ora (0,447 04 m/s), KNT per nodo *Nota 1: Utilizzare minValue e maxValue per indicare l'intervallo. Tipicamente, il valore minimo è zero. * Nota 2: Esistono molti modi diversi per misurare la gamma di velocità. È possibile collegarsi a informazioni su come è stato determinato il valore fornito utilizzando la proprietà valueReference.",
        "de": "Der Geschwindigkeitsbereich des Fahrzeugs. Wenn das Fahrzeug von einem Motor angetrieben wird, sollte die obere Grenze des Geschwindigkeitsbereichs (angegeben durch maxValue) die unter regulären Bedingungen erreichbare Höchstgeschwindigkeit sein. Typische Einheitenkürzel: KMH für km/h, HM für Meilen pro Stunde (0,447 04 m/s), KNT für Knoten *Hinweis 1: Verwenden Sie minValue und maxValue, um den Bereich anzugeben. Typischerweise ist der Minimalwert Null. * Hinweis 2: Es gibt viele verschiedene Möglichkeiten, den Geschwindigkeitsbereich zu messen. Sie können über die valueReference-Eigenschaft auf Informationen verweisen, wie der angegebene Wert ermittelt wurde.",
        "fr": "La plage de vitesse du véhicule. Si le véhicule est propulsé par un moteur, la limite supérieure de la plage de vitesse (indiquée par maxValue) doit être la vitesse maximale atteignable dans des conditions normales. Code(s) d'unité(s) typique(s) : KMH pour km/h, HM pour mile par heure (0,447 04 m/s), KNT pour nœud *Note 1 : Utilisez minValue et maxValue pour indiquer la plage. Généralement, la valeur minimale est zéro. * Note 2 : Il existe de nombreuses façons différentes de mesurer la plage de vitesse. Vous pouvez lier des informations sur la façon dont la valeur donnée a été déterminée en utilisant la propriété valueReference."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "km/h"
    },
    "steeringPosition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "steeringPosition",
      "title": {
        "en": "Steering Position",
        "pt": "Posição da Direção",
        "es": "Posición Del Volante",
        "it": "Posizione Dello Sterzo",
        "de": "Lenkposition",
        "fr": "Position Du Volant"
      },
      "description": {
        "en": "The position of the steering wheel or similar device (mostly for cars).",
        "pt": "A posição do volante ou dispositivo similar (principalmente para carros).",
        "es": "La posición del volante o dispositivo similar (principalmente para automóviles).",
        "it": "La posizione del volante o dispositivo simile (principalmente per le auto).",
        "de": "Die Position des Lenkrads oder einer ähnlichen Vorrichtung (hauptsächlich für Autos).",
        "fr": "La position du volant ou d'un dispositif similaire (principalement pour les voitures)."
      },
      "pointer": {
        "target_entity": "SteeringPositionValue"
      }
    },
    "tongueWeight": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "tongueWeight",
      "title": {
        "en": "Tongue Weight",
        "pt": "Peso da Barra de Reboque",
        "es": "Peso de la Lanza",
        "it": "Peso Sul Gancio",
        "de": "Stützlast",
        "fr": "Poids sur la Flèche"
      },
      "description": {
        "en": "The permitted vertical load (TWR) of a trailer attached to the vehicle. Also referred to as Tongue Load Rating (TLR) or Vertical Load Rating (VLR). Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: You can indicate additional information in the name of the QuantitativeValue node. * Note 2: You may also link to a QualitativeValue node that provides additional information using valueReference. * Note 3: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "A carga vertical permitida (TWR) de um reboque acoplado ao veículo. Também conhecido como Classificação de Carga da Barra (TLR) ou Classificação de Carga Vertical (VLR). Código(s) de unidade típicos: KGM para quilograma, LBR para libra * Nota 1: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 2: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference. * Nota 3: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "La carga vertical permitida (TWR) de un remolque acoplado al vehículo. También se conoce como Clasificación de Carga de la Lanza (TLR) o Clasificación de Carga Vertical (VLR). Código(s) de unidad típicos: KGM para kilogramo, LBR para libra * Nota 1: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 2: También puede enlazar a un nodo QualitativeValue que proporciona información adicional utilizando valueReference. * Nota 3: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il carico verticale consentito (TWR) di un rimorchio agganciato al veicolo. Riferito anche come Classificazione del carico sul timone (TLR) o Classificazione del carico verticale (VLR). Codice/i di unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 2: È inoltre possibile collegare a un nodo QualitativeValue che fornisce ulteriori informazioni utilizzando valueReference. * Nota 3: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Die zulässige vertikale Last (TWR) eines an das Fahrzeug angehängten Anhängers. Auch als Stützlast (TLR) oder Vertikale Lastbewertung (VLR) bezeichnet. Typische Einheitenkürzel: KGM für Kilogramm, LBR für Pfund * Hinweis 1: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Hinweis 2: Sie können auch auf einen QualitativeValue-Knoten verweisen, der zusätzliche Informationen über valueReference bereitstellt. * Hinweis 3: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "La charge verticale permise (TWR) d'une remorque attachée au véhicule. Également appelée charge d'appui (TLR) ou charge verticale (VLR). Code(s) d'unité(s) typique(s) : KGM pour kilogramme, LBR pour livre * Note 1 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 2 : Vous pouvez également créer un lien vers un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference. * Note 3 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des plages."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    },
    "trailerWeight": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "trailerWeight",
      "title": {
        "en": "Trailer Weight",
        "pt": "Peso do Reboque",
        "es": "Peso del Remolque",
        "it": "Peso Rimorchio",
        "de": "Anhängerlast",
        "fr": "Poids de la Remorque"
      },
      "description": {
        "en": "The permitted weight of a trailer attached to the vehicle. Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: You can indicate additional information in the name of the QuantitativeValue node. * Note 2: You may also link to a QualitativeValue node that provides additional information using valueReference. * Note 3: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "O peso permitido de um reboque acoplado ao veículo. Código(s) de unidade típicos: KGM para quilograma, LBR para libra * Nota 1: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 2: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference. * Nota 3: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El peso permitido de un remolque acoplado al vehículo. Código(s) de unidad típicos: KGM para kilogramo, LBR para libra * Nota 1: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 2: También puede enlazar a un nodo QualitativeValue que proporciona información adicional utilizando valueReference. * Nota 3: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il peso consentito di un rimorchio agganciato al veicolo. Codice/i di unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 2: È inoltre possibile collegare a un nodo QualitativeValue che fornisce ulteriori informazioni utilizzando valueReference. * Nota 3: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das zulässige Gewicht eines an das Fahrzeug angehängten Anhängers. Typische Einheitenkürzel: KGM für Kilogramm, LBR für Pfund * Hinweis 1: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Hinweis 2: Sie können auch auf einen QualitativeValue-Knoten verweisen, der zusätzliche Informationen über valueReference bereitstellt. * Hinweis 3: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "Le poids autorisé d'une remorque attachée au véhicule. Code(s) d'unité(s) typique(s) : KGM pour kilogramme, LBR pour livre * Note 1 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 2 : Vous pouvez également créer un lien vers un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference. * Note 3 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des plages."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    },
    "vehicleEngine": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "vehicleEngine",
      "title": {
        "en": "Vehicle Engine",
        "pt": "Motor do Veículo",
        "es": "Motor del Vehículo",
        "it": "Motore del Veicolo",
        "de": "Fahrzeugmotor",
        "fr": "Moteur du Véhicule"
      },
      "description": {
        "en": "Information about the engine or engines of the vehicle.",
        "pt": "Informações sobre o motor ou motores do veículo.",
        "es": "Información sobre el motor o los motores del vehículo.",
        "it": "Informazioni sul motore o sui motori del veicolo.",
        "de": "Informationen zum Motor oder den Motoren des Fahrzeugs.",
        "fr": "Informations sur le ou les moteurs du véhicule."
      },
      "pointer": {
        "target_entity": "EngineSpecification"
      }
    },
    "vehicleSeatingCapacity": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "vehicleSeatingCapacity",
      "title": {
        "en": "Vehicle Seating Capacity",
        "pt": "Capacidade de Assentos do Veículo",
        "es": "Capacidad De Asientos Del Vehículo",
        "it": "Capacità Posti A Sedere Del Veicolo",
        "de": "Sitzplatzkapazität Des Fahrzeugs",
        "fr": "Capacité En Sièges Du Véhicule"
      },
      "description": {
        "en": "The number of passengers that can be seated in the vehicle, both in terms of the physical space available, and in terms of limitations set by law. Typical unit code(s): C62 for persons.",
        "pt": "O número de passageiros que podem ser sentados no veículo, tanto em termos de espaço físico disponível, quanto em termos de limitações definidas por lei. Código(s) de unidade típico(s): C62 para pessoas.",
        "es": "El número de pasajeros que pueden sentarse en el vehículo, tanto en términos del espacio físico disponible como en términos de limitaciones establecidas por ley. Código(s) de unidad típico(s): C62 para personas.",
        "it": "Il numero di passeggeri che possono essere seduti nel veicolo, sia in termini di spazio fisico disponibile, sia in termini di limitazioni stabilite dalla legge. Codici di unità tipici: C62 per persone.",
        "de": "Die Anzahl der Passagiere, die in dem Fahrzeug Platz finden, sowohl hinsichtlich des verfügbaren physikalischen Raums als auch hinsichtlich der gesetzlich festgelegten Beschränkungen. Typischer Einheiten-Code(s): C62 für Personen.",
        "fr": "Le nombre de passagers pouvant être assis dans le véhicule, tant en termes d'espace physique disponible que de limitations légales. Code(s) d'unité typique(s) : C62 pour les personnes."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "vehicleSpecialUsage": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "vehicleSpecialUsage",
      "title": {
        "en": "Vehicle Special Usage",
        "pt": "Uso Especial do Veículo",
        "es": "Uso Especial Del Vehículo",
        "it": "Uso Speciale Del Veicolo",
        "de": "Spezielle Fahrzeugnutzung",
        "fr": "Usage Spécial Du Véhicule"
      },
      "description": {
        "en": "Indicates whether the vehicle has been used for special purposes, like commercial rental, driving school, or as a taxi. The legislation in many countries requires this information to be revealed when offering a car for sale.",
        "pt": "Indica se o veículo foi utilizado para fins especiais, como aluguel comercial, autoescola ou como táxi. A legislação em muitos países exige que esta informação seja revelada ao oferecer um carro para venda.",
        "es": "Indica si el vehículo ha sido utilizado para fines especiales, como alquiler comercial, escuela de conducción o como taxi. La legislación en muchos países exige que esta información se revele al ofrecer un coche a la venta.",
        "it": "Indica se il veicolo è stato utilizzato per scopi speciali, come noleggio commerciale, scuola guida o come taxi. La legislazione in molti paesi richiede che questa informazione sia rivelata quando si offre un'auto in vendita.",
        "de": "Gibt an, ob das Fahrzeug für besondere Zwecke verwendet wurde, wie kommerzielle Vermietung, Fahrschule oder als Taxi. Die Gesetzgebung in vielen Ländern verlangt, dass diese Informationen beim Verkauf eines Autos offengelegt werden.",
        "fr": "Indique si le véhicule a été utilisé à des fins spéciales, telles que la location commerciale, l'auto-école ou comme taxi. La législation dans de nombreux pays exige que cette information soit divulguée lors de l'offre d'une voiture à la vente."
      },
      "pointer": {
        "target_entity": "CarUsageType"
      }
    },
    "vehicleTransmission": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "vehicleTransmission",
      "title": {
        "en": "Vehicle Transmission",
        "pt": "Transmissão do Veículo",
        "es": "Transmisión Del Vehículo",
        "it": "Trasmissione Del Veicolo",
        "de": "Fahrzeuggetriebe",
        "fr": "Transmission Du Véhicule"
      },
      "description": {
        "en": "The type of component used for transmitting the power from a rotating power source to the wheels or other relevant component(s) (\"gearbox\" for cars).",
        "pt": "O tipo de componente usado para transmitir a potência de uma fonte de energia rotativa para as rodas ou outros componentes relevantes (\"caixa de câmbio\" para carros).",
        "es": "El tipo de componente utilizado para transmitir la potencia de una fuente de energía rotativa a las ruedas u otros componentes relevantes (\"caja de cambios\" para automóviles).",
        "it": "Il tipo di componente utilizzato per trasmettere la potenza da una fonte di energia rotante alle ruote o ad altri componenti pertinenti (\"cambio\" per le auto).",
        "de": "Der Typ der Komponente, die zur Übertragung der Leistung von einer rotierenden Energiequelle auf die Räder oder andere relevante Komponenten verwendet wird (\"Getriebe\" für Autos).",
        "fr": "Le type de composant utilisé pour transmettre la puissance d'une source d'énergie rotative aux roues ou à d'autres composants pertinents (« boîte de vitesses » pour les voitures)."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BUS_OR_COACH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BusOrCoach",
  "title": {
    "en": "Bus Or Coach",
    "pt": "Ônibus ou Autocarro",
    "es": "Autobús o Autocar",
    "it": "Autobus o Pullman",
    "de": "Bus oder Reisebus",
    "fr": "Bus ou Car"
  },
  "description": {
    "pt": "Autocarro ou veículo rodoviário de grande porte destinado ao transporte coletivo de passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vehicle",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "acrissCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "acrissCode",
      "title": {
        "en": "Acriss Code",
        "pt": "Código ACRISS",
        "es": "Código ACRISS",
        "it": "Codice ACRISS",
        "de": "ACRISS-Code",
        "fr": "Code ACRISS"
      },
      "description": {
        "en": "The ACRISS Car Classification Code is a code used by many car rental companies, for classifying vehicles. ACRISS stands for Association of Car Rental Industry Systems and Standards.",
        "pt": "O Código de Classificação de Carros ACRISS é um código usado por muitas empresas de aluguel de carros para classificar veículos. ACRISS significa Association of Car Rental Industry Systems and Standards.",
        "es": "El Código de Clasificación de Automóviles ACRISS es un código utilizado por muchas empresas de alquiler de automóviles para clasificar vehículos. ACRISS significa Association of Car Rental Industry Systems and Standards.",
        "it": "Il Codice di Classificazione Auto ACRISS è un codice utilizzato da molte società di autonoleggio per classificare i veicoli. ACRISS sta per Association of Car Rental Industry Systems and Standards.",
        "de": "Der ACRISS Car Classification Code ist ein Code, der von vielen Autovermietungen zur Klassifizierung von Fahrzeugen verwendet wird. ACRISS steht für Association of Car Rental Industry Systems and Standards.",
        "fr": "Le code de classification de voitures ACRISS est un code utilisé par de nombreuses sociétés de location de voitures pour classer les véhicules. ACRISS signifie Association of Car Rental Industry Systems and Standards."
      }
    },
    "roofLoad": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "roofLoad",
      "title": {
        "en": "Roof Load",
        "pt": "Carga no Teto",
        "es": "Carga en el Techo",
        "it": "Carico sul Tetto",
        "de": "Dachlast",
        "fr": "Charge sur le Toit"
      },
      "description": {
        "en": "The permitted total weight of cargo and installations (e.g. a roof rack) on top of the vehicle. Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: You can indicate additional information in the name of the QuantitativeValue node. * Note 2: You may also link to a QualitativeValue node that provides additional information using valueReference * Note 3: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "O peso total permitido de carga e instalações (por exemplo, um rack de teto) na parte superior do veículo. Códigos de unidade típicos: KGM para quilograma, LBR para libra * Nota 1: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 2: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference * Nota 3: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El peso total permitido de carga e instalaciones (p. ej., un portaequipajes) en la parte superior del vehículo. Códigos de unidad típicos: KGM para kilogramos, LBR para libras * Nota 1: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 2: También puede enlazar a un nodo QualitativeValue que proporcione información adicional utilizando valueReference * Nota 3: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il peso totale consentito di carico e installazioni (ad esempio, un portapacchi) sulla parte superiore del veicolo. Codici unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 2: È inoltre possibile collegarsi a un nodo QualitativeValue che fornisce informazioni aggiuntive utilizzando valueReference * Nota 3: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das zulässige Gesamtgewicht von Ladung und Installationen (z. B. ein Dachträger) auf dem Fahrzeug. Typische Einheitenkürzel: KGM für Kilogramm, LBR für Pfund * Anmerkung 1: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Anmerkung 2: Sie können auch über valueReference auf einen QualitativeValue-Knoten verlinken, der zusätzliche Informationen bereitstellt. * Anmerkung 3: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "Le poids total autorisé de la charge et des installations (par exemple, une galerie de toit) sur le véhicule. Codes d'unité typiques : KGM pour kilogramme, LBR pour livre * Note 1 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 2 : Vous pouvez également lier à un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference * Note 3 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des plages."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CAR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Car",
  "title": {
    "en": "Car",
    "pt": "Carro",
    "es": "Coche",
    "it": "Auto",
    "de": "Auto",
    "fr": "Voiture"
  },
  "description": {
    "pt": "Automóvel ligeiro de passageiros com motor próprio."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vehicle",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "acrissCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "acrissCode",
      "title": {
        "en": "Acriss Code",
        "pt": "Código ACRISS",
        "es": "Código ACRISS",
        "it": "Codice ACRISS",
        "de": "ACRISS-Code",
        "fr": "Code ACRISS"
      },
      "description": {
        "en": "The ACRISS Car Classification Code is a code used by many car rental companies, for classifying vehicles. ACRISS stands for Association of Car Rental Industry Systems and Standards.",
        "pt": "O Código de Classificação de Carros ACRISS é um código usado por muitas empresas de aluguel de carros para classificar veículos. ACRISS significa Association of Car Rental Industry Systems and Standards.",
        "es": "El Código de Clasificación de Automóviles ACRISS es un código utilizado por muchas empresas de alquiler de automóviles para clasificar vehículos. ACRISS significa Association of Car Rental Industry Systems and Standards.",
        "it": "Il Codice di Classificazione Auto ACRISS è un codice utilizzato da molte società di autonoleggio per classificare i veicoli. ACRISS sta per Association of Car Rental Industry Systems and Standards.",
        "de": "Der ACRISS Car Classification Code ist ein Code, der von vielen Autovermietungen zur Klassifizierung von Fahrzeugen verwendet wird. ACRISS steht für Association of Car Rental Industry Systems and Standards.",
        "fr": "Le code de classification de voitures ACRISS est un code utilisé par de nombreuses sociétés de location de voitures pour classer les véhicules. ACRISS signifie Association of Car Rental Industry Systems and Standards."
      }
    },
    "roofLoad": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "roofLoad",
      "title": {
        "en": "Roof Load",
        "pt": "Carga no Teto",
        "es": "Carga en el Techo",
        "it": "Carico sul Tetto",
        "de": "Dachlast",
        "fr": "Charge sur le Toit"
      },
      "description": {
        "en": "The permitted total weight of cargo and installations (e.g. a roof rack) on top of the vehicle. Typical unit code(s): KGM for kilogram, LBR for pound * Note 1: You can indicate additional information in the name of the QuantitativeValue node. * Note 2: You may also link to a QualitativeValue node that provides additional information using valueReference * Note 3: Note that you can use minValue and maxValue to indicate ranges.",
        "pt": "O peso total permitido de carga e instalações (por exemplo, um rack de teto) na parte superior do veículo. Códigos de unidade típicos: KGM para quilograma, LBR para libra * Nota 1: Você pode indicar informações adicionais no nome do nó QuantitativeValue. * Nota 2: Você também pode vincular a um nó QualitativeValue que fornece informações adicionais usando valueReference * Nota 3: Observe que você pode usar minValue e maxValue para indicar intervalos.",
        "es": "El peso total permitido de carga e instalaciones (p. ej., un portaequipajes) en la parte superior del vehículo. Códigos de unidad típicos: KGM para kilogramos, LBR para libras * Nota 1: Puede indicar información adicional en el nombre del nodo QuantitativeValue. * Nota 2: También puede enlazar a un nodo QualitativeValue que proporcione información adicional utilizando valueReference * Nota 3: Tenga en cuenta que puede usar minValue y maxValue para indicar rangos.",
        "it": "Il peso totale consentito di carico e installazioni (ad esempio, un portapacchi) sulla parte superiore del veicolo. Codici unità tipici: KGM per chilogrammo, LBR per libbra * Nota 1: È possibile indicare ulteriori informazioni nel nome del nodo QuantitativeValue. * Nota 2: È inoltre possibile collegarsi a un nodo QualitativeValue che fornisce informazioni aggiuntive utilizzando valueReference * Nota 3: Si noti che è possibile utilizzare minValue e maxValue per indicare intervalli.",
        "de": "Das zulässige Gesamtgewicht von Ladung und Installationen (z. B. ein Dachträger) auf dem Fahrzeug. Typische Einheitenkürzel: KGM für Kilogramm, LBR für Pfund * Anmerkung 1: Sie können zusätzliche Informationen im Namen des QuantitativeValue-Knotens angeben. * Anmerkung 2: Sie können auch über valueReference auf einen QualitativeValue-Knoten verlinken, der zusätzliche Informationen bereitstellt. * Anmerkung 3: Beachten Sie, dass Sie minValue und maxValue verwenden können, um Bereiche anzugeben.",
        "fr": "Le poids total autorisé de la charge et des installations (par exemple, une galerie de toit) sur le véhicule. Codes d'unité typiques : KGM pour kilogramme, LBR pour livre * Note 1 : Vous pouvez indiquer des informations supplémentaires dans le nom du nœud QuantitativeValue. * Note 2 : Vous pouvez également lier à un nœud QualitativeValue qui fournit des informations supplémentaires en utilisant valueReference * Note 3 : Notez que vous pouvez utiliser minValue et maxValue pour indiquer des plages."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "kg"
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOTORCYCLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Motorcycle",
  "title": {
    "en": "Motorcycle",
    "pt": "Motocicleta",
    "es": "Motocicleta",
    "it": "Motocicletta",
    "de": "Motorrad",
    "fr": "Moto"
  },
  "description": {
    "pt": "Veículo motorizado de duas rodas concebido para transporte pessoal."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vehicle",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOTORIZED_BICYCLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MotorizedBicycle",
  "title": {
    "en": "Motorized Bicycle",
    "pt": "Bicicleta Motorizada",
    "es": "Bicicleta Motorizada",
    "it": "Bicicletta Motorizzata",
    "de": "Motorisiertes Fahrrad",
    "fr": "Vélo Motorisé"
  },
  "description": {
    "pt": "Bicicleta equipada com motor auxiliar de propulsão."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vehicle",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
