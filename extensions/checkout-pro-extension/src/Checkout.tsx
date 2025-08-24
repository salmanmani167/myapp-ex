import {
  reactExtension,
  Banner,
  BlockStack,
  Checkbox,
  Text,
  Select,
  useApi,
  useApplyAttributeChange,
  useInstructions,
  useTranslate,
  useSettings,
} from "@shopify/ui-extensions-react/checkout";
import { useState } from "react";

// 1. Choose an extension target
export default reactExtension("purchase.checkout.cart-line-list.render-after", () => (
  <Extension />
));

function Extension() {
  const translate = useTranslate();
  const { extension } = useApi();
  const instructions = useInstructions();
  const applyAttributeChange = useApplyAttributeChange();
  const settings = useSettings();
  
  // Get variants from settings
  const variants = Array.isArray(settings.variants) ? settings.variants : [];
  const bannerTitle = typeof settings.banner_title === 'string' ? settings.banner_title : "Checkout Pro Extension";
  
  // State for selected variant and checkbox
  const [selectedVariant, setSelectedVariant] = useState("");
  const [isGiftRequested, setIsGiftRequested] = useState(false);


  // 2. Check instructions for feature availability, see https://shopify.dev/docs/api/checkout-ui-extensions/apis/cart-instructions for details
  if (!instructions.attributes.canUpdateAttributes) {
    // For checkouts such as draft order invoices, cart attributes may not be allowed
    // Consider rendering a fallback UI or nothing at all, if the feature is unavailable
    return (
      <Banner title={bannerTitle} status="warning">
        {translate("attributeChangesAreNotSupported")}
      </Banner>
    );
  }

  // Create variant options for Select component
  const variantOptions = variants.map((variant: any) => ({
    value: variant.id,
    label: `${variant.product?.title || 'Product'} - ${variant.title || 'Variant'}`,
  }));

  // 3. Render a UI
  return (
    <BlockStack border={"dotted"} padding={"tight"}>
      <Banner title={bannerTitle}>
        {translate("welcome", {
          target: <Text emphasis="italic">{extension.target}</Text>,
        })}
      </Banner>
      
      <Checkbox 
        checked={isGiftRequested}
        onChange={onCheckboxChange}
      >
        {translate("iWouldLikeAFreeGiftWithMyOrder")}
      </Checkbox>
      
      {isGiftRequested && variantOptions.length > 0 && (
        <Select
          label="Choose your free gift"
          value={selectedVariant}
          options={[
            { value: "", label: "Select a gift..." },
            ...variantOptions
          ]}
          onChange={onVariantChange}
        />
      )}
    </BlockStack>
  );

  async function onCheckboxChange(isChecked) {
    setIsGiftRequested(isChecked);
    
    if (!isChecked) {
      // Clear variant selection when unchecking
      setSelectedVariant("");
      // Clear both attributes
      await applyAttributeChange({
        key: "requestedFreeGift",
        type: "updateAttribute",
        value: "no",
      });
      await applyAttributeChange({
        key: "selectedGiftVariant",
        type: "updateAttribute",
        value: "",
      });
    } else {
      // 4. Call the API to modify checkout
      const result = await applyAttributeChange({
        key: "requestedFreeGift",
        type: "updateAttribute",
        value: "yes",
      });
      console.log("applyAttributeChange result", result);
    }
  }
  
  async function onVariantChange(variantId: string) {
    setSelectedVariant(variantId);
    
    // Store selected variant ID in checkout attributes
    const result = await applyAttributeChange({
      key: "selectedGiftVariant",
      type: "updateAttribute",
      value: variantId,
    });
    console.log("variant selection result", result);
  }
}